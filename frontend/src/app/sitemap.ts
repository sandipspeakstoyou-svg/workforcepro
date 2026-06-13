import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/** Public marketing pages for search engines. App routes (/dashboard, /admin) are excluded. */
export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/contact", "/privacy", "/terms", "/register", "/login"];
  return routes.map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.7,
  }));
}
