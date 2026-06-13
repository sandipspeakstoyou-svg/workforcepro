import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { ToastProvider } from "@/components/ui/Toast";
import { Analytics } from "@/components/Analytics";
import { getSiteSettings, SITE_URL } from "@/lib/seo";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSettings();
  const title = site?.meta_title || "WorkForcePro — All-in-one HRMS & Office CRM";
  const description =
    site?.meta_description ||
    "Multi-tenant SaaS HRMS: GPS attendance, leave, payroll, projects, CRM & more.";
  const ogImage = site?.og_image_url || undefined;

  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    keywords: site?.meta_keywords || undefined,
    alternates: { canonical: "/" },
    openGraph: {
      title,
      description,
      url: SITE_URL,
      siteName: site?.site_name || "WorkForcePro",
      type: "website",
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
    verification: site?.search_console_id ? { google: site.search_console_id } : undefined,
    robots: { index: true, follow: true },
  };
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full">
        <Analytics />
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
