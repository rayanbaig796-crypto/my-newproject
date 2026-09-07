import type { Metadata } from "next";
import { Dashboard } from "@/features/dashboard/Dashboard";

export const metadata: Metadata = {
  title: "Today",
  robots: { index: false, follow: false },
};

export default function AppHomePage() {
  return <Dashboard />;
}
