import type { Metadata } from "next";
import { AssessmentFlow } from "@/features/onboarding/AssessmentFlow";

export const metadata: Metadata = {
  title: "Build my plan",
  description: "A short assessment about your time, interests and goals.",
  robots: { index: false, follow: false },
};

export default function AssessmentPage() {
  return <AssessmentFlow />;
}
