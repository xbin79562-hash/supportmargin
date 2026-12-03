import type { MetadataRoute } from "next";
import pricingCatalog from "@/data/pricing-catalog.json";
import { getAllPosts } from "@/lib/blog";

// Static routes present research derived from the pricing catalog, so their
// lastModified tracks the catalog verification month (verifiedAt is "YYYY-MM")
// instead of a hand-maintained date.
const siteLastModified = new Date(
  `${pricingCatalog.verifiedAt}-01T00:00:00.000Z`,
);
const baseUrl = "https://supportmargin.com";

/**
 * Q1 extension point: programmatic routes (for example /compare/[a]-vs-[b]
 * and /[vendor]-pricing) will be generated from the pricing catalog here
 * once those templates ship. Returns no routes yet, by design.
 */
function getProgrammaticRoutes(): MetadataRoute.Sitemap {
  return [];
}

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    "/",
    "/gorgias-cost-calculator",
    "/gorgias-pricing",
    "/gorgias-alternatives",
    "/livechat-pricing",
    "/smartsupp-pricing",
    "/text-pricing",
    "/helpdesk-pricing",
    "/zipchat-pricing",
    "/gorgias-vs-livechat",
    "/gorgias-vs-zipchat",
    "/gorgias-vs-smartsupp",
    "/gorgias-vs-helpdesk",
    "/gorgias-vs-text",
    "/livechat-vs-smartsupp",
    "/livechat-vs-helpdesk",
    "/livechat-vs-zipchat",
    "/best-helpdesk-for-shopify",
    "/ai-support-roi-calculator",
    "/blog",
    "/about",
    "/affiliate-disclosure",
    "/privacy-policy",
    "/contact",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: siteLastModified,
    changeFrequency: (route === "/" ? "weekly" : "monthly") as
      | "weekly"
      | "monthly",
    priority: route === "/" ? 1 : route === "/gorgias-cost-calculator" ? 0.9 : 0.6,
  }));

  const postRoutes: MetadataRoute.Sitemap = getAllPosts().map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...postRoutes, ...getProgrammaticRoutes()];
}
