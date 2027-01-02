import type { NextConfig } from "next";

// The site is fully static: `next build` writes plain files to ./out,
// which Cloudflare serves directly (see wrangler.jsonc).
const nextConfig: NextConfig = {
  output: "export",
  // The default image optimizer needs a server. Photos are already compressed WebP.
  images: { unoptimized: true },
};

export default nextConfig;
