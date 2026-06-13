import Script from "next/script";
import { getSiteSettings } from "@/lib/seo";

/** Injects Google Analytics (GA4) only when a measurement ID is set in the CMS. */
export async function Analytics() {
  const site = await getSiteSettings();
  const ga = site?.google_analytics_id?.trim();
  if (!ga) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
      <Script id="ga-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${ga}');`}
      </Script>
    </>
  );
}

export default Analytics;
