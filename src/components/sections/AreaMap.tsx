"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import type { LatLng, LayerGroup, Map as LeafletMap, Marker, Point } from "leaflet";
import "leaflet/dist/leaflet.css";
import Section from "@/components/ui/Section";
import { findMapPoint, parentOf, mapCenter, mapPointHref, mapPoints, mapZoom, selectZoom, type MapPoint, type MapRoute } from "@/configs/map";
import Link from "next/link";
import { withBase } from "@/configs/site";
import ArticleCard from "@/components/articles/ArticleCard";
import MapDetailPanel from "@/components/sections/MapDetailPanel";
import PanelResizeHandle from "@/components/sections/PanelResizeHandle";
import type { ArticleSummary } from "@/lib/article-types";

// Leaflet reads `window` when its module loads, so it is imported only in the browser (inside the effect).
// Only type imports stay at the top of the file.
type Leaflet = typeof import("leaflet");

// The desktop info panel's width. Kept for this visit and saved to localStorage when storage is available.
const PANEL_WIDTH_KEY = "pinehurst-map-panel-width";
const WIDTH_EVENT = "pinehurst-map-panel-width-change";
let widthRaw: string | null | undefined; // undefined until the first read

function readWidthRaw(): string | null {
  if (widthRaw === undefined) {
    try {
      widthRaw = window.localStorage.getItem(PANEL_WIDTH_KEY);
    } catch {
      widthRaw = null; // Storage is blocked: the default width applies.
    }
  }
  return widthRaw;
}

function writeWidth(px: number | null) {
  widthRaw = px === null ? null : String(Math.round(px));
  try {
    if (widthRaw === null) window.localStorage.removeItem(PANEL_WIDTH_KEY);
    else window.localStorage.setItem(PANEL_WIDTH_KEY, widthRaw);
  } catch {
    // The width is just not remembered after this visit.
  }
  window.dispatchEvent(new Event(WIDTH_EVENT));
}

function subscribeWidth(onChange: () => void) {
  window.addEventListener(WIDTH_EVENT, onChange);
  return () => window.removeEventListener(WIDTH_EVENT, onChange);
}

function parseWidth(raw: string | null): number | null {
  const n = raw === null ? NaN : Number(raw);
  return Number.isFinite(n) ? n : null;
}

type Corner = "topLeft" | "topRight" | "bottomLeft" | "bottomRight";
type Hint = { count: number; arrow: string };
type Hints = Record<Corner, Hint | null>;

// Arrows indexed by compass direction, counterclockwise from east (0°).
const ARROWS = ["→", "↗", "↑", "↖", "←", "↙", "↓", "↘"];

// Points an arrow from the view center toward the average position of the given resorts.
function arrowToward(points: typeof mapPoints, center: LatLng): string {
  const avgLat = points.reduce((sum, p) => sum + p.position[0], 0) / points.length;
  const avgLng = points.reduce((sum, p) => sum + p.position[1], 0) / points.length;
  // Scale longitude by cos(latitude) so the angle matches real-world distance.
  const dx = (avgLng - center.lng) * Math.cos((center.lat * Math.PI) / 180);
  const dy = avgLat - center.lat;
  const degrees = (Math.atan2(dy, dx) * 180) / Math.PI;
  return ARROWS[(Math.round(degrees / 45) + 8) % 8];
}

// Each off-screen resort counts toward the map corner nearest to it, measured in screen pixels.
function getHints(L: Leaflet, map: LeafletMap): Hints {
  const bounds = map.getBounds();
  const center = map.getCenter();
  const size = map.getSize();
  const hidden = mapPoints.filter((p) => p.icon === "resort" && !bounds.contains(p.position));

  const corners: Record<Corner, Point> = {
    topLeft: L.point(0, 0),
    topRight: L.point(size.x, 0),
    bottomLeft: L.point(0, size.y),
    bottomRight: L.point(size.x, size.y),
  };

  const groups: Record<Corner, typeof mapPoints> = { topLeft: [], topRight: [], bottomLeft: [], bottomRight: [] };
  for (const point of hidden) {
    const pixel = map.latLngToContainerPoint(point.position);
    let nearest: Corner = "topLeft";
    for (const corner of Object.keys(corners) as Corner[]) {
      if (pixel.distanceTo(corners[corner]) < pixel.distanceTo(corners[nearest])) nearest = corner;
    }
    groups[nearest].push(point);
  }

  const hint = (points: typeof mapPoints): Hint | null =>
    points.length ? { count: points.length, arrow: arrowToward(points, center) } : null;

  return {
    topLeft: hint(groups.topLeft),
    topRight: hint(groups.topRight),
    bottomLeft: hint(groups.bottomLeft),
    bottomRight: hint(groups.bottomRight),
  };
}

function hintText({ count, arrow }: Hint) {
  return `${arrow} ${count} more ski ${count === 1 ? "resort" : "resorts"} this way`;
}

// Corner placement. The bottom-right badge sits above the zoom controls and the attribution.
const badgePosition: Record<Corner, string> = {
  topLeft: "left-3 top-3",
  topRight: "right-3 top-3",
  bottomLeft: "bottom-3 left-3",
  bottomRight: "bottom-24 right-3",
};

// Embedded (home page): map beside a detail panel, plus optional article cards.
// Fullscreen (/area-guide/map and /area-guide/map/<slug>): the map fills the viewport.
// initialSlug opens the map on that pin. Back then returns to the overview.
// allArticles is every article and video, so the detail panel can link to the guides for each pin.
export default function AreaMap({
  articles = [],
  allArticles = [],
  fullscreen = false,
  initialSlug,
}: {
  articles?: ArticleSummary[];
  allArticles?: ArticleSummary[];
  fullscreen?: boolean;
  initialSlug?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [hints, setHints] = useState<Hints>({ topLeft: null, topRight: null, bottomLeft: null, bottomRight: null });
  const initialPoint = initialSlug ? findMapPoint(initialSlug) : undefined;
  const [selectedName, setSelectedName] = useState<string | null>(initialPoint?.name ?? null);
  const selected = mapPoints.find((p) => p.name === selectedName);
  // The Leaflet map, so Back can move its camera.
  const mapRef = useRef<LeafletMap | null>(null);
  // Set by the map effect, so the detail panel can select a pin (e.g. from a group's list).
  const selectRef = useRef<((point: MapPoint) => void) | null>(null);
  // Set by the map effect, so the routes for the selected pin can be cleared on Back.
  const showRoutesRef = useRef<((point?: MapPoint) => void) | null>(null);

  // Keeps the address bar in step with the selected pin. replaceState, so pins do not fill the back history.
  const setAddress = (url: string) => window.history.replaceState(window.history.state, "", url);

  // Back to the map returns to the default position and zoom, and clears the selection.
  const goBack = () => {
    // A place in a group returns to its group.
    const backPin = selected ? parentOf(selected) : undefined;
    if (backPin) {
      selectRef.current?.(backPin);
      return;
    }
    mapRef.current?.flyTo(mapCenter, mapZoom);
    setSelectedName(null);
    showRoutesRef.current?.(undefined);
    if (fullscreen) setAddress(withBase("/area-guide/map"));
  };

  const selectByName = (name: string) => {
    const target = mapPoints.find((p) => p.name === name);
    if (target) selectRef.current?.(target);
  };

  // Full-screen map, desktop: the info panel's width can be dragged. Null means the default (22rem).
  const frameRef = useRef<HTMLDivElement>(null);
  const panelW = parseWidth(useSyncExternalStore(subscribeWidth, readWidthRaw, () => null));
  const widthRange = (): [number, number] => {
    const W = frameRef.current?.clientWidth ?? 1200;
    return [288, Math.min(640, W * 0.6)];
  };
  const currentWidth = () => panelW ?? 352; // 22rem

  // The embedded map (home page) is created only when its area is about to scroll into view. Full-screen maps load at once.
  const [ready, setReady] = useState(fullscreen);
  useEffect(() => {
    if (fullscreen || ready) return;
    const target = ref.current;
    if (!target) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [fullscreen, ready]);

  // The map is created once per mount, when it is ready. fullscreen and initialSlug don't change while the page is open,
  // so they are read here without being listed as dependencies.
  useEffect(() => {
    if (!ready) return;
    let map: LeafletMap | undefined;
    let observer: ResizeObserver | undefined;
    let cancelled = false;

    import("leaflet").then(({ default: L }) => {
      const container = ref.current;
      if (cancelled || !container) return;

      const icons = {
        lodge: L.icon({ iconUrl: withBase("/map/icon-1.svg"), iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] }),
        resort: L.icon({ iconUrl: withBase("/map/icon-2.svg"), iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] }),
        hiking: L.icon({ iconUrl: withBase("/map/icon-3.svg"), iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] }),
        food: L.icon({ iconUrl: withBase("/map/icon-4.svg"), iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] }),
        shopping: L.icon({ iconUrl: withBase("/map/icon-5.svg"), iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] }),
        town: L.icon({ iconUrl: withBase("/map/icon-6.svg"), iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] }),
        driving: L.icon({ iconUrl: withBase("/map/icon-7.svg"), iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] }),
        airport: L.icon({ iconUrl: withBase("/map/icon-8.svg"), iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] }),
        park: L.icon({ iconUrl: withBase("/map/icon-9.svg"), iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] }),
        springs: L.icon({ iconUrl: withBase("/map/icon-10.svg"), iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] }),
        gondola: L.icon({ iconUrl: withBase("/map/icon-11.svg"), iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] }),
        landmark: L.icon({ iconUrl: withBase("/map/icon-12.svg"), iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] }),
      };

      const m = L.map(container, {
        center: mapCenter,
        zoom: mapZoom,
        scrollWheelZoom: fullscreen,
        zoomControl: false,
      });
      map = m;
      mapRef.current = m;
      L.control.zoom({ position: "bottomright" }).addTo(m);

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(m);

      // Selecting a pin: save the overview on the first selection, show the pin's details, and move the camera.
      // A group flies to its expandZoom, so its places appear. Other pins fly to a zoom that shows them.
      // A route is drawn as a white casing with the route colour on top, with a label at its first point.
      // Clicking a route calls onClick, which selects the pin the route belongs to.
      // pane: an optional Leaflet pane. Routes in the top pane are drawn above the pin markers.
      const drawRoutes = (routes: MapRoute[], onClick: () => void, pane?: string) => {
        const paneOption = pane ? { pane } : {};
        const layer = L.layerGroup();
        for (const route of routes) {
          L.polyline(route.path, { color: "#ffffff", weight: 9, lineCap: "round", lineJoin: "round", ...paneOption })
            .on("click", onClick)
            .addTo(layer);
          const line = L.polyline(route.path, { color: route.color, weight: 5, lineCap: "round", lineJoin: "round", ...paneOption }).on(
            "click",
            onClick
          );
          if (route.hoverOnly) {
            // Shown while the mouse is over the line, and not as a permanent label.
            line.bindTooltip(route.label, { sticky: true, className: "route-label" });
          } else {
            L.circleMarker(route.path[0], { radius: 6, color: route.color, weight: 3, fillColor: "#ffffff", fillOpacity: 1 })
              .bindTooltip(route.label, { permanent: true, direction: "left", offset: [-14, 0], className: "route-label" })
              .addTo(layer);
          }
          line.addTo(layer);
        }
        return layer;
      };

      // Markers sit at z-index 600 and the default overlay at 400. This pane sits above the markers.
      m.createPane("topRoutes").style.zIndex = "650";
      const drawnRoutes = new Set<MapRoute>();
      // Routes marked routesAlwaysVisible stay on the map. Their pins are not selected, so they are drawn once here.
      for (const point of mapPoints) {
        if (point.routes && point.routesAlwaysVisible) {
          // Two pins can share one route object (the Peak to Peak end pins). Draw each route object once.
          const fresh = point.routes.filter((route) => !drawnRoutes.has(route));
          fresh.forEach((route) => drawnRoutes.add(route));
          if (fresh.length) drawRoutes(fresh, () => selectRef.current?.(point), "topRoutes").addTo(m);
        }
      }

      // Routes for the selected pin. One layer at a time, so selecting another pin or Back clears them.
      let routeLayer: LayerGroup | undefined;
      // The selected pin is drawn above every other pin. The previous one goes back to its normal stacking.
      let raised: { marker: Marker; base: number } | undefined;
      const raisePin = (point?: MapPoint) => {
        if (raised) raised.marker.setZIndexOffset(raised.base);
        raised = undefined;
        const marker = point ? markers.get(point.name) : undefined;
        if (!point || !marker) return;
        const base = point.icon === "lodge" ? 1000 : 0;
        marker.setZIndexOffset(base + 10000);
        raised = { marker, base };
      };

      const showRoutes = (point?: MapPoint) => {
        raisePin(point);
        routeLayer?.remove();
        routeLayer = undefined;
        // Always-visible routes are already drawn, so they are not drawn again here.
        if (!point?.routes || point.routesAlwaysVisible) return;
        routeLayer = drawRoutes(point.routes, () => selectRef.current?.(point)).addTo(m);
      };
      showRoutesRef.current = showRoutes;

      // Routes are framed with the pin, so the whole road and its labels are on screen.
      const routeBounds = (point: MapPoint) =>
        L.latLngBounds([point.position, ...(point.routes ?? []).flatMap((route) => route.path)]);

      // Phones have a smaller map, so pins are shown one zoom level further out.
      const phoneZoom = (z: number) => (fullscreen && window.matchMedia("(max-width: 1023px)").matches ? z - 1 : z);

      // Selecting a pin: show the pin's details and routes, and move the camera.
      // A group flies to its expandZoom, so its places appear. Other pins fly to a zoom that shows them.
      const selectPoint = (point: MapPoint) => {
        setSelectedName(point.name);
        if (fullscreen) setAddress(withBase(mapPointHref(point)));
        showRoutes(point);
        if (point.routes) {
          m.flyToBounds(routeBounds(point), { padding: [40, 40], maxZoom: phoneZoom(point.zoom ?? 15) });
        } else {
          // A group keeps its expandZoom, since that is when its places appear.
          const target = point.expandZoom ?? phoneZoom(Math.max(m.getZoom(), selectZoom(point)));
          m.flyTo(point.position, target);
        }
      };
      selectRef.current = selectPoint;

      if (initialPoint) {
        // Open on the pin.
        showRoutes(initialPoint);
        if (initialPoint.routes) {
          m.fitBounds(routeBounds(initialPoint), { padding: [40, 40], maxZoom: phoneZoom(initialPoint.zoom ?? 15), animate: false });
        } else {
          m.setView(initialPoint.position, phoneZoom(selectZoom(initialPoint)), { animate: false });
        }
      }

      // One marker per pin. syncGroups decides which markers are on the map at the current zoom.
      const markers = new Map<string, Marker>();
      for (const point of mapPoints) {
        // zIndexOffset keeps the lodge pin above the other markers where they overlap.
        const marker = L.marker(point.position, {
          icon: icons[point.icon],
          title: point.name,
          zIndexOffset: point.icon === "lodge" ? 1000 : 0,
        });
        marker.on("click", () => selectPoint(point));
        markers.set(point.name, marker);
        marker.addTo(m);
      }

      // Below a group's expandZoom the group pin shows and its members are hidden. At expandZoom and above, it is the reverse.
      const syncGroups = () => {
        const zoom = m.getZoom();
        for (const group of mapPoints) {
          if (!group.members) continue;
          const groupMarker = markers.get(group.name);
          const expanded = zoom >= (group.expandZoom ?? Infinity);
          if (groupMarker) {
            if (expanded) m.removeLayer(groupMarker);
            else m.addLayer(groupMarker);
          }
          for (const name of group.members) {
            const member = markers.get(name);
            if (!member) continue;
            if (expanded) m.addLayer(member);
            else m.removeLayer(member);
          }
        }
      };
      syncGroups();
      // The initial pin is raised here, because the markers did not exist when it was first shown.
      if (initialPoint) raisePin(initialPoint);
      m.on("zoomend", syncGroups);

      // Re-measure Leaflet when its container changes size, e.g. when the panel opens or the window resizes.
      observer = new ResizeObserver(() => m.invalidateSize());
      observer.observe(container);

      const updateHints = () => setHints(getHints(L, m));
      m.on("moveend", updateHints);
      updateHints();
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
      selectRef.current = null;
      showRoutesRef.current = null;
      mapRef.current = null;
      map?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const mapPane = (
    // isolate keeps Leaflet's high z-index layers inside the map, so they stay under the sticky header.
    <div
      className={
        fullscreen
          ? selected
            // With a pin selected, phones show the map at 3:2 and the panel fills the rest.
            ? "relative isolate aspect-[3/2] w-full shrink-0 overflow-hidden lg:aspect-auto lg:h-full lg:min-h-0 lg:flex-1"
            // With nothing selected, the map fills the whole screen.
            : "relative isolate min-h-0 flex-1 overflow-hidden"
          : "relative isolate overflow-hidden rounded-2xl border border-line bg-surface"
      }
    >
      <div
        ref={ref}
        // Full-screen: pinned to the pane's edges, so the map does not depend on percentage heights (some phone browsers do not resolve them).
        className={fullscreen ? "absolute inset-0" : "h-[28rem] w-full bg-line md:h-[36rem]"}
        role="region"
        aria-label="Map of the area around Pinehurst Mountain Lodge"
      />
      {/* Hidden while a pin is selected. The map is zoomed in on that place, so the "more resorts this way" hints are clutter. */}
      {!selected &&
        (Object.keys(hints) as Corner[]).map((corner) => {
          const hint = hints[corner];
          return hint ? (
            <p
              key={corner}
              className={`pointer-events-none absolute z-[1000] rounded-full bg-surface px-3 py-1 text-sm font-medium text-ink shadow-md ${badgePosition[corner]}`}
            >
              {hintText(hint)}
            </p>
          ) : null;
        })}
    </div>
  );

  const panel = (
    <MapDetailPanel
      point={selected}
      allArticles={allArticles}
      onBack={goBack}
      onSelect={selectByName}
      fullscreen={fullscreen}
    />
  );

  if (fullscreen) {
    // Fills the viewport below the 4rem header. The panel is a right column on desktop and a sheet below the map on phones.
    // On desktop, the divider between the map and the panel sets the panel's width through a CSS variable.
    const sizeVars = { "--panel-w": panelW === null ? undefined : `${panelW}px` } as CSSProperties;
    return (
      <div ref={frameRef} className="flex h-[calc(100dvh-4rem)] flex-col lg:flex-row" style={sizeVars}>
        {mapPane}
        <div className="hidden lg:flex lg:self-stretch">
          <PanelResizeHandle
            label="Resize the info panel"
            getValue={currentWidth}
            getRange={widthRange}
            onChange={writeWidth}
            onReset={() => writeWidth(null)}
          />
        </div>
        {panel}
      </div>
    );
  }

  return (
    <Section id="map" eyebrow="Explore" title="Around the Lodge">
      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        {mapPane}
        {panel}
      </div>
      <Link href="/area-guide/map" className="mt-6 inline-block font-medium text-accent underline underline-offset-4">
        View the full-screen map
      </Link>

      {articles.length > 0 && (
        <div className="mt-12">
          <h3 className="text-2xl font-semibold tracking-tight text-ink">Local guides</h3>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {articles.map((article) => (
              <ArticleCard key={article.href} article={article} />
            ))}
          </div>
          <Link href="/things-to-do" className="mt-8 inline-block font-medium text-accent underline underline-offset-4">
            See all guides
          </Link>
        </div>
      )}
    </Section>
  );
}
