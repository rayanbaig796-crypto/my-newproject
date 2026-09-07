import type { Metadata } from "next";
import { ResetFlow } from "@/features/reset/ResetFlow";

export const metadata: Metadata = {
  title: "Reset",
  robots: { index: false, follow: false },
};

export default function ResetPage() {
  return <ResetFlow />;
}
