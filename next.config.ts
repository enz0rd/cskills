import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: false,
  // Security scores written by scripts/scan.ts and read with fs by getCatalog().
  outputFileTracingIncludes: {
    "/*": ["src/lib/catalog/generated/*.json"],
    "/**": ["src/lib/catalog/generated/*.json"],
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
