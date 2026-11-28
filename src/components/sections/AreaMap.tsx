"use client";

import { useEffect, useRef, useState } from "react";
import type { LatLng, Map as LeafletMap, Point } from "leaflet";
import "leaflet/dist/leaflet.css";
import Section from "@/components/ui/Section";
import { findMapPoint, mapCenter, mapPointHref, mapPoints, mapZoom } from "@/configs/map";
import Link from "next/link";
import { withBase } from "@/configs/site";
import ArticleCard from "@/components/articles/ArticleCard";
import MapDetailPanel from "@/components/sections/MapDetailPanel";
import type { ArticleSummary } from "@/lib/article-types";

// Leaflet reads `window` when its module loads, so it is imported only in the browser (inside the effect).
// Only type imports stay at the top of the file.
type Leaflet = typeof import("leaflet");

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
// initialSlug opens the map centered on that pin. Back then returns to the overview.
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
  // The Leaflet map and the view from before the first pin click, so Back can return to it.
  const mapRef = useRef<LeafletMap | null>(null);
  const previousView = useRef<{ center: LatLng; zoom: number } | null>(null);

  // Returns to the view saved before the first pin click, and clears the selection.
  const goBack = () => {
    const view = previousView.current;
    previousView.current = null;
    if (view) mapRef.current?.flyTo(view.center, view.zoom);
    setSelectedName(null);
    if (fullscreen) setAddress(withBase("/area-guide/map"));
  };

  // Keeps the address bar in step with the selected pin. replaceState, so pins do not fill the back history.
  const setAddress = (url: string) => window.history.replaceState(window.history.state, "", url);

  // The map is created once per mount. fullscreen and initialSlug don't change while the page is open,
  // so they are read here without being listed as dependencies.
  useEffect(() => {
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

      if (initialPoint) {
        // Open on the pin. The overview is saved so the Back button can return to it.
        previousView.current = { center: L.latLng(mapCenter), zoom: mapZoom };
        m.setView(initialPoint.position, 15, { animate: false });
      }

      for (const point of mapPoints) {
        // zIndexOffset keeps the lodge pin above the other markers where they overlap.
        L.marker(point.position, {
          icon: icons[point.icon],
          title: point.name,
          zIndexOffset: point.icon === "lodge" ? 1000 : 0,
        })
          .on("click", () => {
            // Save the overview only on the first pin click, so Back returns there and not to another pin.
            if (!previousView.current) previousView.current = { center: m.getCenter(), zoom: m.getZoom() };
            setSelectedName(point.name);
            if (fullscreen) setAddress(withBase(mapPointHref(point)));
            // Zoom in to a street-level view of the place, or stay put if the map is already closer.
            m.flyTo(point.position, Math.max(m.getZoom(), 15));
          })
          .addTo(m);
      }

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
      mapRef.current = null;
      map?.remove();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mapPane = (
    // isolate keeps Leaflet's high z-index layers inside the map, so they stay under the sticky header.
    <div
      className={
        fullscreen
          ? "relative isolate min-h-0 flex-1 overflow-hidden"
          : "relative isolate overflow-hidden rounded-2xl border border-line bg-surface"
      }
    >
      <div
        ref={ref}
        className={fullscreen ? "h-full w-full" : "h-[28rem] w-full md:h-[36rem]"}
        role="region"
        aria-label="Map of the area around Pinehurst Mountain Lodge"
      />
      {(Object.keys(hints) as Corner[]).map((corner) => {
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
    <MapDetailPanel point={selected} allArticles={allArticles} onBack={goBack} fullscreen={fullscreen} />
  );

  if (fullscreen) {
    // Fills the viewport below the 4rem header. The panel is a right column on desktop and a sheet below the map on phones.
    return (
      <div className="flex h-[calc(100dvh-4rem)] flex-col lg:flex-row">
        {mapPane}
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
