import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AreaMap from "@/components/sections/AreaMap";
import JsonLd from "@/components/seo/JsonLd";
import { mapPointHref, mapPointSlug, mapPoints, findMapPoint } from "@/configs/map";
import { pageMetadata } from "@/configs/metadata";
import { breadcrumbJsonLd } from "@/configs/seo";
import { getAllPosts } from "@/lib/articles";

// Only the pins listed in configs/map.ts exist. Anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return mapPoints.map((point) => ({ slug: mapPointSlug(point) }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const point = findMapPoint(slug);
  if (!point) return {};

  return pageMetadata({
    title: `${point.name} on the Area Map`,
    description: point.details?.summary ?? `${point.name}, near Pinehurst Mtn Lodge in Rollinsville, Colorado.`,
    path: mapPointHref(point),
    cover: "area_guide",
  });
}

export default async function MapPointPage({ params }: Props) {
  const { slug } = await params;
  const point = findMapPoint(slug);
  if (!point) notFound();

  return (
    <main className="flex-1">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Things to Do", path: "/things-to-do" },
          { name: "Area Map", path: "/area-guide/map" },
          { name: point.name, path: mapPointHref(point) },
        ])}
      />
      <AreaMap fullscreen initialSlug={slug} allArticles={getAllPosts()} />
    </main>
  );
}
