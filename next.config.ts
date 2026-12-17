import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page is behind a login and shows live Sheet data, so pages render per
  // request. Sheet reads are cached separately for 60s in lib/data (unstable_cache).
  cacheComponents: false,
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
