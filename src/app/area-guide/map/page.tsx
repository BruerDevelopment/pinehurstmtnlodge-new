import AreaMap from "@/components/sections/AreaMap";
import { pageMetadata } from "@/configs/metadata";
import { getAllPosts } from "@/lib/articles";

// Full-screen area map. Pin pages live at /area-guide/map/<slug>.
export const metadata = pageMetadata({
  title: "Area Map",
  description: "Interactive map of Rollinsville and the ski resorts and lodge near Pinehurst Mtn Lodge.",
  path: "/area-guide/map",
  cover: "area_guide",
});

export default function AreaGuideMapPage() {
  return (
    <main className="flex-1">
      <AreaMap fullscreen allArticles={getAllPosts()} />
    </main>
  );
}
