import type { Metadata } from "next";
import { LearnLibrary } from "@/features/knowledge/LearnLibrary";

export const metadata: Metadata = {
  title: "Learn",
  robots: { index: false, follow: false },
};

export default function LearnPage() {
  return <LearnLibrary />;
}
