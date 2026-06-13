import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Keep the authenticated app and admin panel out of search results.
      disallow: ["/dashboard", "/admin", "/settings", "/employees", "/payroll", "/profile"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
