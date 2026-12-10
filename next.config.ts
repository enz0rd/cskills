import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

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

// next-intl reads the locale from the [locale] root segment (src/i18n/request.ts).
export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);
