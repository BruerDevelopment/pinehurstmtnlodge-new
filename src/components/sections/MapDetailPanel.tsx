"use client";

import { useState } from "react";
import Link from "next/link";
import { mapPointHref, type MapPoint } from "@/configs/map";
import { absoluteUrl, withBase } from "@/configs/site";
import { articleHref, type ArticleSummary } from "@/lib/article-types";

// Shows details for the map pin that was clicked.
// Embedded: beside the map on desktop, below it on phones.
// Fullscreen: a right column on desktop, and a sheet below the map on phones (capped so the map keeps room).
export default function MapDetailPanel({
  point,
  allArticles,
  onBack,
  fullscreen = false,
}: {
  point?: MapPoint;
  allArticles: ArticleSummary[];
  onBack?: () => void;
  fullscreen?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  if (!point) {
    return (
      <aside
        aria-live="polite"
        className={
          fullscreen
            ? "hidden rounded-2xl bg-surface p-6 text-muted lg:flex lg:w-[22rem] lg:shrink-0 lg:items-center"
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

  async function copyLink(target: MapPoint) {
    try {
      await navigator.clipboard.writeText(absoluteUrl(mapPointHref(target)));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be blocked. The address bar still shows the link.
    }
  }

  const shell = fullscreen
    ? "flex min-h-0 max-h-[45%] shrink-0 flex-col gap-4 overflow-y-auto overscroll-contain border-t border-line bg-surface p-6 lg:h-full lg:max-h-none lg:w-[22rem] lg:border-l lg:border-t-0"
    : "flex max-h-[28rem] flex-col gap-4 overflow-y-auto overscroll-contain rounded-2xl bg-surface p-6 md:max-h-[36rem]";

  return (
    <aside aria-live="polite" className={shell}>
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to the previous map view"
          className="self-start rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-page"
        >
          ← Back to map
        </button>
      )}

      {details?.photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={withBase(details.photo.src)}
          alt={details.photo.alt}
          className="aspect-[4/3] w-full rounded-xl object-cover"
        />
      )}

      <div>
        <h3 className="text-xl font-semibold tracking-tight text-ink">{point.name}</h3>
        {details?.driveTime && <p className="mt-1 text-sm text-muted">{details.driveTime} from the lodge</p>}
      </div>

      {details?.summary && <p className="leading-7 text-muted">{details.summary}</p>}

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

      <button
        type="button"
        onClick={() => copyLink(point)}
        className="self-start text-sm font-medium text-accent underline underline-offset-4"
      >
        {copied ? "Link copied" : "Copy link to this place"}
      </button>
    </aside>
  );
}
