import { existsSync } from "node:fs";
import type { NextConfig } from "next";

// The deck is one persistent client app: slides change through a local store
// and history.replaceState, never through Next navigation. A plain static
// export is all it needs, so Cache Components / Partial Prefetching stay off.
const nextConfig: NextConfig = {
  output: "export",
  reactStrictMode: true,
  devIndicators: false,
  env: {
    // Intro music is optional: drop public/intro.mp3 in and rebuild.
    NEXT_PUBLIC_INTRO_AUDIO: existsSync("public/intro.mp3") ? "1" : "",
    // Versions the service worker cache so each deploy replaces the old one.
    NEXT_PUBLIC_BUILD_ID: Date.now().toString(36),
  },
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
