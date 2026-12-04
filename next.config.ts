import type { NextConfig } from "next";

/**
 * Next.js configuration for Orb Education.
 *
 * - `cacheComponents` + `partialPrefetching` are the Next.js 16.5 recommended
 *   defaults (dynamic-by-default data, opt-in caching via `use cache`).
 * - Tailwind CSS v4 is compiled through the official Turbopack loader.
 *
 * Orb OS integration note: if this module is later mounted under a sub-path of
 * the Orb OS shell (e.g. `/education`), add `basePath` here — routes inside
 * `src/app` must not hard-code that prefix. See docs/architecture/overview.md.
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ["*.e2b.app"],
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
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
