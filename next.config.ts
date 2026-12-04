import type { NextConfig } from "next";

// src/lib/blog.ts reads Markdown from disk at runtime via fs.readFileSync, so
// static file tracing cannot discover the posts. Without this, the Netlify
// server handler ships without the Markdown and a cache-miss fall-through
// (e.g. a Google Search Console live inspection) resolves to notFound() -> 404.
// Keys are route globs; `[slug]` is escaped so picomatch matches the dynamic
// segment literally instead of treating it as a character class. Fully static
// pages have no server trace and are unaffected by this option.
const blogMarkdownIncludes = ["./src/content/blog/**/*"];

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    // The Tailwind stylesheet is ~6 KB gzipped, so inlining it in <head>
    // removes the render-blocking stylesheet request Lighthouse flagged
    // (~150 ms wasted) at the cost of re-sending those bytes with each
    // page's HTML — the right trade for mostly first-visit search traffic.
    inlineCss: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    "/blog": blogMarkdownIncludes,
    "/blog/\\[slug\\]": blogMarkdownIncludes,
    "/sitemap.xml": blogMarkdownIncludes,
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
