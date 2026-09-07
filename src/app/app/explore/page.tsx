import type { Metadata } from "next";
import { ExploreView } from "@/features/community/ExploreView";

export const metadata: Metadata = {
  title: "Explore",
  robots: { index: false, follow: false },
};

export default function ExplorePage() {
  return <ExploreView />;
}
