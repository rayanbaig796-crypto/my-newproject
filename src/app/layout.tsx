import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "UNROT — Turn wasted time into a better life",
    template: "%s · UNROT",
  },
  description:
    "UNROT learns how you spend your time, what you care about, and what you want to improve — then gives you something better to do.",
  applicationName: "UNROT",
  openGraph: {
    title: "UNROT — Turn wasted time into a better life",
    description:
      "An assessment, a realistic plan, and one button for the moment you were about to scroll.",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#eceae4",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2.5 focus:text-paper-2"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
