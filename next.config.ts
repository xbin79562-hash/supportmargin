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
