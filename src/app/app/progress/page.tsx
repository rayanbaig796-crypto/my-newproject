import type { Metadata } from "next";
import { ProgressView } from "@/features/progress/ProgressView";

export const metadata: Metadata = {
  title: "Progress",
  robots: { index: false, follow: false },
};

export default function ProgressPage() {
  return <ProgressView />;
}
