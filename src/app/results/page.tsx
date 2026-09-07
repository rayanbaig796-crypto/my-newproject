import type { Metadata } from "next";
import { ResultsView } from "@/features/onboarding/ResultsView";

export const metadata: Metadata = {
  title: "Your starting point",
  robots: { index: false, follow: false },
};

export default function ResultsPage() {
  return <ResultsView />;
}
