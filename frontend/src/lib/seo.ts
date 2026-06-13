// Server-side fetch of the public site/SEO settings (used by metadata, sitemap,
// robots and analytics). Reads the API base from env so it works without axios.

export interface PublicSiteSettings {
  site_name?: string;
  tagline?: string | null;
  logo_url?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  meta_keywords?: string | null;
  og_image_url?: string | null;
  google_analytics_id?: string | null;
  search_console_id?: string | null;
}

const API = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.workforcepro.com";

export async function getSiteSettings(): Promise<PublicSiteSettings | null> {
  try {
    const res = await fetch(`${API}/site`, { next: { revalidate: 300 } });
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data as PublicSiteSettings) ?? null;
  } catch {
    return null;
  }
}
