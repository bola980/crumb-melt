import type { Metadata } from "next";
import "./globals.css";
import SmoothScrollProvider from "@/components/SmoothScrollProvider";
import SiteNav from "@/components/SiteNav";

export const metadata: Metadata = {
  title: "CRUMB & MELT — Warm Small-Batch Cookies",
  description:
    "One chocolate chip cookie, rebuilt as the ultimate s'mores. Baked at 6 AM, gone by the weekend.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;0,6..72,800;1,6..72,500;1,6..72,700&family=Public+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        {/* Preload the first scrubber frames (frame 0 highest priority) so
            the canvas shows the product on first paint, before the JS
            batch preload even starts. */}
        <link
          rel="preload"
          as="image"
          href="/frames/frame_0001_v2.webp"
          fetchPriority="high"
        />
        <link rel="preload" as="image" href="/frames/frame_0002_v2.webp" />
        <link rel="preload" as="image" href="/frames/frame_0003_v2.webp" />
        <link rel="preload" as="image" href="/frames/frame_0004_v2.webp" />
        <link rel="preload" as="image" href="/frames/frame_0005_v2.webp" />
      </head>
      <body>
        <SmoothScrollProvider>
          <SiteNav />
          {children}
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
