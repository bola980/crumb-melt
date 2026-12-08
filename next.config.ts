import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Static export: the Vercel project was created as a static site (framework preset "Other"), so it deploys the repo without running a Next.js build — that served a 404 once index.html was removed. Exporting statically + vercel.json build/output settings makes the deploy work without dashboard access. */
  output: "export",
  /* Frame sequences never change without a filename change: cache them
     immutably. NOTE: `output: "export"` ignores headers() at build time,
     so the same headers are also set in vercel.json, which is what Vercel
     actually serves for a static deployment. */
  async headers() {
    return [
      {
        source: "/frames/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
