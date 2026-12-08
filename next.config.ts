import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Static export: the Vercel project was created as a static site (framework preset "Other"), so it deploys the repo without running a Next.js build — that served a 404 once index.html was removed. Exporting statically + vercel.json build/output settings makes the deploy work without dashboard access. */
  output: "export",
};

export default nextConfig;
