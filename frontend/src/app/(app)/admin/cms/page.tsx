"use client";

import { useState } from "react";
import { api, apiError, API_URL, getToken } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, EmptyState, TableSkeleton } from "@/components/ui/Misc";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import {
  Palette,
  Phone,
  Share2,
  PanelBottom,
  ScrollText,
  ToggleRight,
  Upload,
  Image as ImageIcon,
  Save,
  Plus,
  Trash2,
  ShieldAlert,
  Search,
} from "lucide-react";

type Tab = "brand" | "contact" | "social" | "footer" | "legal" | "widgets" | "seo";

interface FooterLink {
  label: string;
  url: string;
}

interface SiteSettings {
  site_name?: string;
  tagline?: string;
  logo?: string;
  logo_url?: string;
  contact_email?: string;
  contact_phone?: string;
  whatsapp_number?: string;
  address?: string;
  business_hours?: string;
  facebook_url?: string;
  twitter_url?: string;
  linkedin_url?: string;
  instagram_url?: string;
  youtube_url?: string;
  footer_about?: string;
  footer_links?: FooterLink[] | null;
  copyright_text?: string;
  privacy_policy?: string;
  terms?: string;
  enable_chatbot?: boolean;
  enable_whatsapp?: boolean;
  enable_call?: boolean;
  meta_title?: string;
  meta_description?: string;
  meta_keywords?: string;
  og_image?: string;
  og_image_url?: string;
  google_analytics_id?: string;
  search_console_id?: string;
}

const TABS: { key: Tab; label: string; icon: React.ReactNode }[] = [
  { key: "brand", label: "Brand & Logo", icon: <Palette size={16} /> },
  { key: "contact", label: "Contact", icon: <Phone size={16} /> },
  { key: "social", label: "Social", icon: <Share2 size={16} /> },
  { key: "footer", label: "Footer", icon: <PanelBottom size={16} /> },
  { key: "legal", label: "Legal", icon: <ScrollText size={16} /> },
  { key: "seo", label: "SEO", icon: <Search size={16} /> },
  { key: "widgets", label: "Widgets", icon: <ToggleRight size={16} /> },
];

export default function AdminCmsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("brand");

  const { data, loading, reload } = useFetch(
    async () => (await api.get("/admin/site-settings")).data.data as SiteSettings,
    []
  );

  if (user?.role !== "super_admin") {
    return (
      <div>
        <PageHeader title="Website CMS" subtitle="Manage your public website content." />
        <Card>
          <EmptyState
            icon={<ShieldAlert size={24} />}
            title="Access restricted"
            subtitle="Only super administrators can manage the public website content."
          />
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Website CMS" subtitle="Edit the content of your public-facing website." />

      <div className="flex flex-wrap gap-2 mb-6">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={tab === t.key ? "btn-primary" : "btn-outline"}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Card>
          <TableSkeleton rows={5} cols={2} />
        </Card>
      ) : (
        <>
          {tab === "brand" && <BrandTab data={data} reload={reload} />}
          {tab === "contact" && <ContactTab data={data} reload={reload} />}
          {tab === "social" && <SocialTab data={data} reload={reload} />}
          {tab === "footer" && <FooterTab data={data} reload={reload} />}
          {tab === "legal" && <LegalTab data={data} reload={reload} />}
          {tab === "seo" && <SeoTab data={data} reload={reload} />}
          {tab === "widgets" && <WidgetsTab data={data} reload={reload} />}
        </>
      )}
    </div>
  );
}

type TabProps = { data: SiteSettings | null; reload: () => void };

function useSettingsSave() {
  const { success, error } = useToast();
  const [saving, setSaving] = useState(false);

  const save = async (payload: Record<string, unknown>, reload: () => void) => {
    setSaving(true);
    try {
      await api.put("/admin/site-settings", payload);
      success("Settings saved.");
      reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  return { save, saving };
}

/* ---------------------------------------------------------- Brand & Logo */

function BrandTab({ data, reload }: TabProps) {
  const { success, error } = useToast();
  const { save, saving } = useSettingsSave();
  const [form, setForm] = useState({ site_name: "", tagline: "" });
  const [loaded, setLoaded] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  if (data && !loaded) {
    setForm({ site_name: String(data.site_name ?? ""), tagline: String(data.tagline ?? "") });
    if (data.logo_url) setLogoUrl(String(data.logo_url));
    else if (data.logo) setLogoUrl(`${API_URL.replace("/api/v1", "")}/storage/${String(data.logo)}`);
    setLoaded(true);
  }

  const uploadLogo = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("logo", file);
      const res = await fetch(`${API_URL}/admin/site-settings/logo`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: fd,
      });
      const json = (await res.json()) as Record<string, unknown>;
      if (!res.ok) throw new Error(String(json?.message ?? "Upload failed"));
      const payload = (json?.data as Record<string, unknown>) ?? json;
      const url = payload?.logo_url ?? json?.logo_url;
      if (url) setLogoUrl(String(url));
      success("Logo uploaded.");
      reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader title="Brand" subtitle="Your website name and tagline." />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save({ site_name: form.site_name, tagline: form.tagline }, reload);
          }}
          className="grid gap-4 p-5"
        >
          <Field label="Site Name">
            <Input value={form.site_name} onChange={(e) => set("site_name", e.target.value)} />
          </Field>
          <Field label="Tagline">
            <Input value={form.tagline} onChange={(e) => set("tagline", e.target.value)} />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" loading={saving}>
              <Save size={14} /> Save Brand
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <CardHeader title="Logo" subtitle="Shown across the public website." />
        <div className="flex flex-col items-center gap-4 p-5">
          <div className="grid h-32 w-32 place-items-center overflow-hidden rounded-2xl border border-dashed border-ink-300 bg-ink-50">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="Site logo" className="h-full w-full object-contain" />
            ) : (
              <ImageIcon size={28} className="text-ink-300" />
            )}
          </div>
          <label className="w-full">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadLogo(file);
                e.target.value = "";
              }}
            />
            <span className="btn-outline w-full justify-center cursor-pointer">
              <Upload size={14} /> {uploading ? "Uploading…" : "Upload Logo"}
            </span>
          </label>
          <p className="text-center text-xs text-ink-400">PNG or SVG, transparent background works best.</p>
        </div>
      </Card>
    </div>
  );
}

/* --------------------------------------------------------------- Contact */

function ContactTab({ data, reload }: TabProps) {
  const { save, saving } = useSettingsSave();
  const [form, setForm] = useState({
    contact_email: "",
    contact_phone: "",
    whatsapp_number: "",
    address: "",
    business_hours: "",
  });
  const [loaded, setLoaded] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  if (data && !loaded) {
    setForm({
      contact_email: String(data.contact_email ?? ""),
      contact_phone: String(data.contact_phone ?? ""),
      whatsapp_number: String(data.whatsapp_number ?? ""),
      address: String(data.address ?? ""),
      business_hours: String(data.business_hours ?? ""),
    });
    setLoaded(true);
  }

  return (
    <Card>
      <CardHeader title="Contact" subtitle="Public contact details and availability." />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save({ ...form }, reload);
        }}
        className="grid gap-4 p-5 sm:grid-cols-2"
      >
        <Field label="Contact Email">
          <Input type="email" value={form.contact_email} onChange={(e) => set("contact_email", e.target.value)} />
        </Field>
        <Field label="Contact Phone">
          <Input value={form.contact_phone} onChange={(e) => set("contact_phone", e.target.value)} />
        </Field>
        <Field label="WhatsApp Number">
          <Input value={form.whatsapp_number} onChange={(e) => set("whatsapp_number", e.target.value)} />
        </Field>
        <Field label="Business Hours">
          <Input
            value={form.business_hours}
            onChange={(e) => set("business_hours", e.target.value)}
            placeholder="Mon–Fri, 9am–6pm"
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Address">
            <Textarea value={form.address} onChange={(e) => set("address", e.target.value)} />
          </Field>
        </div>
        <div className="flex justify-end sm:col-span-2">
          <Button type="submit" loading={saving}>
            <Save size={14} /> Save Contact
          </Button>
        </div>
      </form>
    </Card>
  );
}

/* ---------------------------------------------------------------- Social */

function SocialTab({ data, reload }: TabProps) {
  const { save, saving } = useSettingsSave();
  const [form, setForm] = useState({
    facebook_url: "",
    twitter_url: "",
    linkedin_url: "",
    instagram_url: "",
    youtube_url: "",
  });
  const [loaded, setLoaded] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  if (data && !loaded) {
    setForm({
      facebook_url: String(data.facebook_url ?? ""),
      twitter_url: String(data.twitter_url ?? ""),
      linkedin_url: String(data.linkedin_url ?? ""),
      instagram_url: String(data.instagram_url ?? ""),
      youtube_url: String(data.youtube_url ?? ""),
    });
    setLoaded(true);
  }

  return (
    <Card>
      <CardHeader title="Social Links" subtitle="Links to your social media profiles." />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save({ ...form }, reload);
        }}
        className="grid gap-4 p-5 sm:grid-cols-2"
      >
        <Field label="Facebook URL">
          <Input value={form.facebook_url} onChange={(e) => set("facebook_url", e.target.value)} placeholder="https://facebook.com/…" />
        </Field>
        <Field label="Twitter / X URL">
          <Input value={form.twitter_url} onChange={(e) => set("twitter_url", e.target.value)} placeholder="https://x.com/…" />
        </Field>
        <Field label="LinkedIn URL">
          <Input value={form.linkedin_url} onChange={(e) => set("linkedin_url", e.target.value)} placeholder="https://linkedin.com/…" />
        </Field>
        <Field label="Instagram URL">
          <Input value={form.instagram_url} onChange={(e) => set("instagram_url", e.target.value)} placeholder="https://instagram.com/…" />
        </Field>
        <Field label="YouTube URL">
          <Input value={form.youtube_url} onChange={(e) => set("youtube_url", e.target.value)} placeholder="https://youtube.com/…" />
        </Field>
        <div className="flex justify-end sm:col-span-2">
          <Button type="submit" loading={saving}>
            <Save size={14} /> Save Social
          </Button>
        </div>
      </form>
    </Card>
  );
}

/* ---------------------------------------------------------------- Footer */

function FooterTab({ data, reload }: TabProps) {
  const { save, saving } = useSettingsSave();
  const [form, setForm] = useState({ footer_about: "", copyright_text: "" });
  const [links, setLinks] = useState<FooterLink[]>([]);
  const [loaded, setLoaded] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  if (data && !loaded) {
    setForm({
      footer_about: String(data.footer_about ?? ""),
      copyright_text: String(data.copyright_text ?? ""),
    });
    setLinks(Array.isArray(data.footer_links) ? data.footer_links : []);
    setLoaded(true);
  }

  const updateLink = (i: number, k: keyof FooterLink, v: string) =>
    setLinks((prev) => prev.map((l, idx) => (idx === i ? { ...l, [k]: v } : l)));
  const addLink = () => setLinks((prev) => [...prev, { label: "", url: "" }]);
  const removeLink = (i: number) => setLinks((prev) => prev.filter((_, idx) => idx !== i));

  return (
    <Card>
      <CardHeader title="Footer" subtitle="Footer text, copyright and quick links." />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(
            {
              footer_about: form.footer_about,
              copyright_text: form.copyright_text,
              footer_links: links.filter((l) => l.label || l.url),
            },
            reload
          );
        }}
        className="grid gap-4 p-5"
      >
        <Field label="Footer About">
          <Textarea value={form.footer_about} onChange={(e) => set("footer_about", e.target.value)} />
        </Field>
        <Field label="Copyright Text">
          <Input
            value={form.copyright_text}
            onChange={(e) => set("copyright_text", e.target.value)}
            placeholder="© 2026 Your Company. All rights reserved."
          />
        </Field>

        <Field label="Footer Links" hint="Quick links shown in the website footer.">
          <div className="space-y-2">
            {links.length === 0 && <p className="text-sm text-ink-400">No links yet.</p>}
            {links.map((link, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <Input
                  className="flex-1 min-w-[140px]"
                  value={link.label}
                  onChange={(e) => updateLink(i, "label", e.target.value)}
                  placeholder="Label"
                />
                <Input
                  className="flex-[2] min-w-[180px]"
                  value={link.url}
                  onChange={(e) => updateLink(i, "url", e.target.value)}
                  placeholder="https://…"
                />
                <Button type="button" variant="ghost" onClick={() => removeLink(i)} className="text-rose-600">
                  <Trash2 size={15} />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" onClick={addLink}>
              <Plus size={14} /> Add Link
            </Button>
          </div>
        </Field>

        <div className="flex justify-end">
          <Button type="submit" loading={saving}>
            <Save size={14} /> Save Footer
          </Button>
        </div>
      </form>
    </Card>
  );
}

/* ----------------------------------------------------------------- Legal */

function LegalTab({ data, reload }: TabProps) {
  const { save, saving } = useSettingsSave();
  const [form, setForm] = useState({ privacy_policy: "", terms: "" });
  const [loaded, setLoaded] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  if (data && !loaded) {
    setForm({
      privacy_policy: String(data.privacy_policy ?? ""),
      terms: String(data.terms ?? ""),
    });
    setLoaded(true);
  }

  return (
    <Card>
      <CardHeader title="Legal" subtitle="Privacy policy and terms of service." />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save({ ...form }, reload);
        }}
        className="grid gap-4 p-5"
      >
        <Field label="Privacy Policy" hint="HTML supported.">
          <Textarea
            className="min-h-[260px] font-mono text-xs"
            value={form.privacy_policy}
            onChange={(e) => set("privacy_policy", e.target.value)}
          />
        </Field>
        <Field label="Terms of Service" hint="HTML supported.">
          <Textarea
            className="min-h-[260px] font-mono text-xs"
            value={form.terms}
            onChange={(e) => set("terms", e.target.value)}
          />
        </Field>
        <div className="flex justify-end">
          <Button type="submit" loading={saving}>
            <Save size={14} /> Save Legal
          </Button>
        </div>
      </form>
    </Card>
  );
}

/* --------------------------------------------------------------- Widgets */

function WidgetsTab({ data, reload }: TabProps) {
  const { save, saving } = useSettingsSave();
  const [form, setForm] = useState({
    enable_chatbot: false,
    enable_whatsapp: false,
    enable_call: false,
  });
  const [loaded, setLoaded] = useState(false);
  const set = (k: keyof typeof form, v: boolean) => setForm((f) => ({ ...f, [k]: v }));

  if (data && !loaded) {
    setForm({
      enable_chatbot: Boolean(data.enable_chatbot),
      enable_whatsapp: Boolean(data.enable_whatsapp),
      enable_call: Boolean(data.enable_call),
    });
    setLoaded(true);
  }

  return (
    <Card>
      <CardHeader title="Floating Widgets" subtitle="Toggle the helper widgets shown on the website." />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save({ ...form }, reload);
        }}
        className="grid gap-4 p-5"
      >
        <label className="flex items-center gap-2 text-sm text-ink-600">
          <input
            type="checkbox"
            className="rounded"
            checked={form.enable_chatbot}
            onChange={(e) => set("enable_chatbot", e.target.checked)}
          />
          Enable chatbot widget
        </label>
        <label className="flex items-center gap-2 text-sm text-ink-600">
          <input
            type="checkbox"
            className="rounded"
            checked={form.enable_whatsapp}
            onChange={(e) => set("enable_whatsapp", e.target.checked)}
          />
          Enable WhatsApp button
        </label>
        <label className="flex items-center gap-2 text-sm text-ink-600">
          <input
            type="checkbox"
            className="rounded"
            checked={form.enable_call}
            onChange={(e) => set("enable_call", e.target.checked)}
          />
          Enable click-to-call button
        </label>
        <div className="flex justify-end">
          <Button type="submit" loading={saving}>
            <Save size={14} /> Save Widgets
          </Button>
        </div>
      </form>
    </Card>
  );
}

/* ------------------------------------------------------------------- SEO */

function SeoTab({ data, reload }: TabProps) {
  const { success, error } = useToast();
  const { save, saving } = useSettingsSave();
  const [form, setForm] = useState({
    meta_title: "",
    meta_description: "",
    meta_keywords: "",
    google_analytics_id: "",
    search_console_id: "",
  });
  const [loaded, setLoaded] = useState(false);
  const [ogUrl, setOgUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  if (data && !loaded) {
    setForm({
      meta_title: String(data.meta_title ?? ""),
      meta_description: String(data.meta_description ?? ""),
      meta_keywords: String(data.meta_keywords ?? ""),
      google_analytics_id: String(data.google_analytics_id ?? ""),
      search_console_id: String(data.search_console_id ?? ""),
    });
    if (data.og_image_url) setOgUrl(String(data.og_image_url));
    setLoaded(true);
  }

  const uploadOg = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("og_image", file);
      const res = await fetch(`${API_URL}/admin/site-settings/og-image`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: fd,
      });
      const json = (await res.json()) as Record<string, unknown>;
      if (!res.ok) throw new Error(String(json?.message ?? "Upload failed"));
      const payload = (json?.data as Record<string, unknown>) ?? json;
      const url = payload?.og_image_url ?? json?.og_image_url;
      if (url) setOgUrl(String(url));
      success("Social share image updated.");
      reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader title="Search engine listing" subtitle="How your site appears on Google and when shared." />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(form, reload);
          }}
          className="grid gap-4 p-5"
        >
          <Field label="Meta Title" hint={`${form.meta_title.length}/60 recommended`}>
            <Input value={form.meta_title} onChange={(e) => set("meta_title", e.target.value)} placeholder="WorkForcePro — All-in-one HRMS & Office CRM" />
          </Field>
          <Field label="Meta Description" hint={`${form.meta_description.length}/160 recommended`}>
            <Textarea value={form.meta_description} onChange={(e) => set("meta_description", e.target.value)} rows={3} placeholder="A premium multi-company HRMS + CRM…" />
          </Field>
          <Field label="Meta Keywords" hint="Comma-separated">
            <Input value={form.meta_keywords} onChange={(e) => set("meta_keywords", e.target.value)} placeholder="HRMS, payroll software, GPS attendance" />
          </Field>

          <div className="border-t border-[var(--border)] pt-4 grid gap-4">
            <Field label="Google Analytics ID" hint="GA4 measurement ID, e.g. G-XXXXXXX">
              <Input value={form.google_analytics_id} onChange={(e) => set("google_analytics_id", e.target.value)} placeholder="G-XXXXXXXXXX" />
            </Field>
            <Field label="Google Search Console verification" hint="The content value of the google-site-verification meta tag">
              <Input value={form.search_console_id} onChange={(e) => set("search_console_id", e.target.value)} placeholder="abcdEFGh1234..." />
            </Field>
          </div>

          <div className="flex justify-end">
            <Button type="submit" loading={saving}><Save size={14} /> Save SEO</Button>
          </div>
        </form>
      </Card>

      {/* OG image */}
      <Card>
        <CardHeader title="Social share image" subtitle="Shown when your link is shared (1200×630 recommended)." />
        <div className="p-5">
          <div className="aspect-[1200/630] w-full rounded-xl border border-[var(--border)] bg-ink-50 grid place-items-center overflow-hidden mb-4">
            {ogUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={ogUrl} alt="OG preview" className="w-full h-full object-cover" />
            ) : (
              <ImageIcon size={28} className="text-ink-300" />
            )}
          </div>
          <label className="btn-outline w-full cursor-pointer">
            <Upload size={14} /> {uploading ? "Uploading…" : "Upload image"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadOg(f); }}
            />
          </label>
        </div>
      </Card>
    </div>
  );
}
