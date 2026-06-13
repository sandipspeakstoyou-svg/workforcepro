"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";

export interface SiteSettings {
  site_name: string;
  tagline?: string | null;
  logo_url?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  whatsapp_number?: string | null;
  address?: string | null;
  business_hours?: string | null;
  social?: Record<string, string>;
  footer_about?: string | null;
  footer_links?: { label: string; url: string }[];
  copyright_text?: string | null;
  privacy_policy?: string | null;
  terms?: string | null;
  enable_chatbot?: boolean;
  enable_whatsapp?: boolean;
  enable_call?: boolean;
}

const DEFAULTS: SiteSettings = {
  site_name: "WorkForcePro",
  contact_email: "sandipspeakstoyou@gmail.com",
  contact_phone: "+919123862657",
  whatsapp_number: "919123862657",
  address: "Kumaraswamy Layout, Bangalore, Karnataka, India",
  business_hours: "Mon–Sat, 9:30 AM – 6:30 PM IST",
  enable_chatbot: true,
  enable_whatsapp: true,
  enable_call: true,
};

const SiteContext = createContext<SiteSettings>(DEFAULTS);

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [site, setSite] = useState<SiteSettings>(DEFAULTS);

  useEffect(() => {
    api.get("/site")
      .then((res) => setSite({ ...DEFAULTS, ...res.data.data }))
      .catch(() => {});
  }, []);

  return <SiteContext.Provider value={site}>{children}</SiteContext.Provider>;
}

export function useSite() {
  return useContext(SiteContext);
}
