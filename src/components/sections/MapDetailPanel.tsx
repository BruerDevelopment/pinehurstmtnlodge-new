"use client";

import { useState } from "react";
import Link from "next/link";
import { mapPointHref, memberPoints, parentOf, type MapPoint } from "@/configs/map";
import { absoluteUrl, withBase } from "@/configs/site";
import { articleHref, type ArticleSummary } from "@/lib/article-types";
import PhotoGallery from "@/components/ui/PhotoGallery";

// Shows details for the map pin that was clicked.
// Embedded: beside the map on desktop, below it on phones.
// Fullscreen: a right column on desktop, and a sheet below the map on phones (capped so the map keeps room).
export default function MapDetailPanel({
  point,
  allArticles,
  onBack,
  onSelect,
  fullscreen = false,
}: {
  point?: MapPoint;
  allArticles: ArticleSummary[];
  onBack?: () => void;
  // Selects another pin by name, e.g. a place in a group's list or the group a place belongs to.
  onSelect?: (name: string) => void;
  fullscreen?: boolean;
}) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");

  if (!point) {
    return (
      <aside
        aria-live="polite"
        className={
          fullscreen
            ? "hidden min-h-0 flex-1 items-center justify-center overflow-y-auto border-t border-line bg-surface p-6 text-muted lg:flex lg:h-full lg:flex-none lg:w-[var(--panel-w,22rem)] lg:border-l lg:border-t-0"
            : "flex items-center rounded-2xl bg-surface p-6 text-muted"
        }
      >
        Select a pin on the map to see details about that place.
      </aside>
    );
  }

  const details = point.details;
  // Resolve each article slug to a real article. Slugs that match nothing are skipped.
  const guides = (details?.articles ?? [])
    .map((slug) => allArticles.find((a) => a.href === articleHref({ routePath: slug })))
    .filter((a): a is ArticleSummary => Boolean(a));

  // Copies text without the clipboard API, which browsers only allow on secure pages (https or localhost).
  // Phones on a local network address (http) need this fallback.
  function copyWithTextField(text: string): boolean {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    field.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(field);
    return ok;
  }

  async function copyLink(target: MapPoint) {
    const url = absoluteUrl(mapPointHref(target));
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) ok = copyWithTextField(url);
    setCopyStatus(ok ? "copied" : "failed");
    window.setTimeout(() => setCopyStatus("idle"), 2000);
  }

  const shell = fullscreen
    ? "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain border-t border-line bg-surface p-6 lg:h-full lg:flex-none lg:w-[var(--panel-w,22rem)] lg:border-l lg:border-t-0"
    // On phones the panel grows with its content, so touches scroll the page. Larger screens cap it and scroll inside.
    : "flex flex-col gap-4 rounded-2xl bg-surface p-6 md:max-h-[36rem] md:overflow-y-auto md:overscroll-contain";

  return (
    <aside aria-live="polite" className={shell}>
      <div className="flex items-center justify-between gap-3">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to the previous map view"
            className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-page"
          >
            {parentOf(point) ? `← Back to ${parentOf(point)?.name}` : "← Back to map"}
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={() => copyLink(point)}
          className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-surface hover:opacity-90"
        >
          {copyStatus === "copied" ? "Link copied" : copyStatus === "failed" ? "Copy not available" : "Share Pin"}
        </button>
      </div>

      <div>
        <h3 className="text-xl font-semibold tracking-tight text-ink">{point.name}</h3>
        {details?.subtitle ? (
          <p className="mt-1 text-sm text-muted">{details.subtitle}</p>
        ) : (
          details?.driveTime && <p className="mt-1 text-sm text-muted">{details.driveTime} from the lodge</p>
        )}
      </div>

      {details?.summary && <p className="leading-7 text-muted">{details.summary}</p>}

      {details?.facts && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {details.facts.map((fact) => (
            <div key={fact.label} className="contents">
              <dt className="font-semibold text-ink">{fact.label}</dt>
              <dd className="text-muted">{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {point.routes && (
        <p className="text-sm text-muted">
          Showing Old Stagecoach Road: the upper route (blue) from Hwy 119, and the lower route (orange) from the top of
          Rollinsville.
        </p>
      )}

      {/* A group lists its places. A place in a group gets a Back button to its group instead. */}
      {memberPoints(point).length > 0 && (
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-accent">Places in {point.name}</h4>
          <ul className="mt-3 space-y-2">
            {memberPoints(point).map((member) => (
              <li key={member.name}>
                <button
                  type="button"
                  onClick={() => onSelect?.(member.name)}
                  className="font-medium text-ink hover:text-accent"
                >
                  {member.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}


      {details?.website && (
        <a
          href={details.website}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-accent underline underline-offset-4"
        >
          Official website
        </a>
      )}

      {guides.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-accent">Area guides</h4>
          <ul className="mt-3 space-y-3">
            {guides.map((guide) => (
              <li key={guide.href}>
                <Link href={guide.href} className="font-medium text-ink hover:text-accent">
                  {guide.title}
                </Link>
                <p className="text-sm text-muted">{guide.category}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {details?.photos && details.photos.length > 0 && (
        <div>
          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent">Photos</h4>
          <PhotoGallery
            photos={details.photos.map((photo) => ({ src: withBase(photo.src), alt: photo.alt }))}
            columns="grid-cols-2"
            previewCount={4}
          />
        </div>
      )}
    </aside>
  );
}
