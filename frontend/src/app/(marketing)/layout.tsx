import { PublicNavbar } from "@/components/marketing/PublicNavbar";
import { PublicFooter } from "@/components/marketing/PublicFooter";
import { ChatBot } from "@/components/marketing/ChatBot";
import { FloatingButtons } from "@/components/marketing/FloatingButtons";
import { ScrollProgress } from "@/components/marketing/ScrollProgress";
import { SiteProvider } from "@/lib/site";
import { getSiteSettings, SITE_URL } from "@/lib/seo";

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const site = await getSiteSettings();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site?.site_name || "WorkForcePro",
    url: SITE_URL,
    logo: site?.logo_url || `${SITE_URL}/icon.png`,
    description: site?.meta_description || "All-in-one HRMS & Office CRM.",
  };

  return (
    <SiteProvider>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ScrollProgress />
      <div className="min-h-screen flex flex-col bg-white">
        <PublicNavbar />
        <main className="flex-1">{children}</main>
        <PublicFooter />
      </div>
      <FloatingButtons />
      <ChatBot />
    </SiteProvider>
  );
}
