import type { NextConfig } from "next";

// The deck is one persistent client app: slides change through a local store
// and history.replaceState, never through Next navigation. A plain static
// export is all it needs, so Cache Components / Partial Prefetching stay off.
const nextConfig: NextConfig = {
  output: "export",
  reactStrictMode: true,
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
