"use client";

import { useState } from "react";
import { api, apiError, API_URL, getToken } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, EmptyState, TableSkeleton } from "@/components/ui/Misc";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea, Select } from "@/components/ui/Field";
import {
  Building2,
  Mail,
  Bell,
  IdCard,
  Upload,
  Image as ImageIcon,
  Save,
  CheckCircle2,
} from "lucide-react";

type Tab = "company" | "smtp" | "push" | "template";

const TABS: { key: Tab; label: string; icon: React.ReactNode }[] = [
  { key: "company", label: "Company & Logo", icon: <Building2 size={16} /> },
  { key: "smtp", label: "Email (SMTP)", icon: <Mail size={16} /> },
  { key: "push", label: "Push (Firebase)", icon: <Bell size={16} /> },
  { key: "template", label: "ID Card Template", icon: <IdCard size={16} /> },
];

export default function CompanySettingsPage() {
  const { can } = useAuth();
  const [tab, setTab] = useState<Tab>("company");

  if (!can("settings.update")) {
    return (
      <div>
        <PageHeader title="Company & Integrations" subtitle="Manage your company profile and integrations." />
        <Card>
          <EmptyState
            icon={<Building2 size={24} />}
            title="Access restricted"
            subtitle="You don't have permission to manage company settings. Contact your administrator for access."
          />
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Company & Integrations"
        subtitle="Manage your company profile, email, push notifications and ID card template."
      />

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

      {tab === "company" && <CompanyTab />}
      {tab === "smtp" && <SmtpTab />}
      {tab === "push" && <PushTab />}
      {tab === "template" && <TemplateTab />}
    </div>
  );
}

/* ----------------------------------------------------------- Company & Logo */

function CompanyTab() {
  const { success, error } = useToast();
  const { data, loading, reload } = useFetch(
    async () => (await api.get("/company")).data.data as Record<string, unknown>,
    []
  );

  const [form, setForm] = useState({
    name: "",
    contact_person: "",
    mobile: "",
    email: "",
    address: "",
    gst_number: "",
    industry: "",
    timezone: "",
    currency: "",
  });
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  if (data && !loaded) {
    setForm({
      name: String(data.name ?? ""),
      contact_person: String(data.contact_person ?? ""),
      mobile: String(data.mobile ?? ""),
      email: String(data.email ?? ""),
      address: String(data.address ?? ""),
      gst_number: String(data.gst_number ?? ""),
      industry: String(data.industry ?? ""),
      timezone: String(data.timezone ?? ""),
      currency: String(data.currency ?? ""),
    });
    if (data.logo) {
      setLogoUrl(`${API_URL.replace("/api/v1", "")}/storage/${String(data.logo)}`);
    }
    setLoaded(true);
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/company", { ...form });
      success("Company profile updated.");
      reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  const uploadLogo = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("logo", file);
      const res = await fetch(`${API_URL}/company/logo`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: fd,
      });
      const json = (await res.json()) as Record<string, unknown>;
      if (!res.ok) throw new Error(String(json?.message ?? "Upload failed"));
      const url = (json?.data as Record<string, unknown>)?.logo_url ?? json?.logo_url;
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
        <CardHeader title="Company Profile" subtitle="Your organisation's primary details." />
        {loading ? (
          <TableSkeleton rows={4} cols={2} />
        ) : (
          <form onSubmit={save} className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Company Name">
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} required />
            </Field>
            <Field label="Contact Person">
              <Input value={form.contact_person} onChange={(e) => set("contact_person", e.target.value)} />
            </Field>
            <Field label="Mobile">
              <Input value={form.mobile} onChange={(e) => set("mobile", e.target.value)} />
            </Field>
            <Field label="Email">
              <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
            </Field>
            <Field label="GST Number">
              <Input value={form.gst_number} onChange={(e) => set("gst_number", e.target.value)} />
            </Field>
            <Field label="Industry">
              <Input value={form.industry} onChange={(e) => set("industry", e.target.value)} />
            </Field>
            <Field label="Timezone">
              <Input value={form.timezone} onChange={(e) => set("timezone", e.target.value)} placeholder="Asia/Kolkata" />
            </Field>
            <Field label="Currency">
              <Input value={form.currency} onChange={(e) => set("currency", e.target.value)} placeholder="INR" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Address">
                <Textarea value={form.address} onChange={(e) => set("address", e.target.value)} />
              </Field>
            </div>
            <div className="flex justify-end sm:col-span-2">
              <Button type="submit" loading={saving}>
                <Save size={14} /> Save Profile
              </Button>
            </div>
          </form>
        )}
      </Card>

      <Card>
        <CardHeader title="Company Logo" subtitle="Used on ID cards and documents." />
        <div className="flex flex-col items-center gap-4 p-5">
          <div className="grid h-32 w-32 place-items-center overflow-hidden rounded-2xl border border-dashed border-ink-300 bg-ink-50">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="Company logo" className="h-full w-full object-contain" />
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
          <p className="text-center text-xs text-ink-400">PNG or JPG, square works best.</p>
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------- SMTP */

function SmtpTab() {
  const { success, error } = useToast();
  const { data, loading, reload } = useFetch(
    async () => (await api.get("/settings/mail")).data.data as Record<string, unknown>,
    []
  );

  const [form, setForm] = useState({
    host: "",
    port: "",
    username: "",
    password: "",
    encryption: "tls",
    from_address: "",
    from_name: "",
    notify_emails: "",
    notify_on_enquiry: false,
    is_active: false,
  });
  const [hasPassword, setHasPassword] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testTo, setTestTo] = useState("");
  const [testing, setTesting] = useState(false);

  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  if (data && !loaded) {
    setForm({
      host: String(data.host ?? ""),
      port: String(data.port ?? ""),
      username: String(data.username ?? ""),
      password: "",
      encryption: String(data.encryption ?? "tls"),
      from_address: String(data.from_address ?? ""),
      from_name: String(data.from_name ?? ""),
      notify_emails: String(data.notify_emails ?? ""),
      notify_on_enquiry: Boolean(data.notify_on_enquiry),
      is_active: Boolean(data.is_active),
    });
    setHasPassword(Boolean(data.has_password));
    setLoaded(true);
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        host: form.host,
        port: form.port ? Number(form.port) : null,
        username: form.username,
        encryption: form.encryption,
        from_address: form.from_address,
        from_name: form.from_name,
        notify_emails: form.notify_emails,
        notify_on_enquiry: form.notify_on_enquiry,
        is_active: form.is_active,
      };
      if (form.password) payload.password = form.password;
      await api.put("/settings/mail", payload);
      success("SMTP settings saved.");
      reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async () => {
    if (!testTo) return;
    setTesting(true);
    try {
      await api.post("/settings/mail/test", { to: testTo });
      success("Test email sent.");
    } catch (err) {
      error(apiError(err));
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card>
      <CardHeader title="Email (SMTP)" subtitle="Outgoing mail server configuration." />
      {loading ? (
        <TableSkeleton rows={4} cols={2} />
      ) : (
        <>
          <form onSubmit={save} className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Host">
              <Input value={form.host} onChange={(e) => set("host", e.target.value)} placeholder="smtp.example.com" />
            </Field>
            <Field label="Port">
              <Input type="number" value={form.port} onChange={(e) => set("port", e.target.value)} placeholder="587" />
            </Field>
            <Field label="Username">
              <Input value={form.username} onChange={(e) => set("username", e.target.value)} />
            </Field>
            <Field label="Password" hint={hasPassword ? "Leave blank to keep the existing password." : undefined}>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                placeholder={hasPassword ? "•••• (unchanged)" : ""}
              />
            </Field>
            <Field label="Encryption">
              <Select value={form.encryption} onChange={(e) => set("encryption", e.target.value)}>
                <option value="tls">TLS</option>
                <option value="ssl">SSL</option>
                <option value="">None</option>
              </Select>
            </Field>
            <Field label="From Name">
              <Input value={form.from_name} onChange={(e) => set("from_name", e.target.value)} />
            </Field>
            <Field label="From Address">
              <Input type="email" value={form.from_address} onChange={(e) => set("from_address", e.target.value)} />
            </Field>
            <Field label="Notify Emails" hint="Comma-separated recipients for system notifications.">
              <Input value={form.notify_emails} onChange={(e) => set("notify_emails", e.target.value)} />
            </Field>

            <div className="flex flex-col gap-2 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm text-ink-600">
                <input
                  type="checkbox"
                  className="rounded"
                  checked={form.notify_on_enquiry}
                  onChange={(e) => set("notify_on_enquiry", e.target.checked)}
                />
                Notify on new enquiry
              </label>
              <label className="flex items-center gap-2 text-sm text-ink-600">
                <input
                  type="checkbox"
                  className="rounded"
                  checked={form.is_active}
                  onChange={(e) => set("is_active", e.target.checked)}
                />
                SMTP active
              </label>
            </div>

            <div className="flex justify-end sm:col-span-2">
              <Button type="submit" loading={saving}>
                <Save size={14} /> Save SMTP Settings
              </Button>
            </div>
          </form>

          <div className="flex flex-wrap items-end gap-3 border-t border-[var(--border)] p-5">
            <div className="flex-1 min-w-[220px]">
              <Field label="Send Test Email" hint="Send a test message to verify your configuration.">
                <Input
                  type="email"
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                  placeholder="recipient@example.com"
                />
              </Field>
            </div>
            <Button variant="outline" loading={testing} disabled={!testTo} onClick={sendTest}>
              <Mail size={14} /> Send Test Email
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}

/* --------------------------------------------------------------- Firebase */

function PushTab() {
  const { success, error } = useToast();
  const { data, loading, reload } = useFetch(
    async () => (await api.get("/settings/push")).data.data as Record<string, unknown>,
    []
  );

  const [form, setForm] = useState({
    project_id: "",
    service_account_json: "",
    server_key: "",
    notify_new_lead: false,
    notify_approvals: false,
    is_active: false,
  });
  const [hasServiceAccount, setHasServiceAccount] = useState(false);
  const [hasServerKey, setHasServerKey] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  if (data && !loaded) {
    setForm({
      project_id: String(data.project_id ?? ""),
      service_account_json: "",
      server_key: "",
      notify_new_lead: Boolean(data.notify_new_lead),
      notify_approvals: Boolean(data.notify_approvals),
      is_active: Boolean(data.is_active),
    });
    setHasServiceAccount(Boolean(data.has_service_account));
    setHasServerKey(Boolean(data.has_server_key));
    setLoaded(true);
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        project_id: form.project_id,
        notify_new_lead: form.notify_new_lead,
        notify_approvals: form.notify_approvals,
        is_active: form.is_active,
      };
      if (form.service_account_json) payload.service_account_json = form.service_account_json;
      if (form.server_key) payload.server_key = form.server_key;
      await api.put("/settings/push", payload);
      success("Push settings saved.");
      reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async () => {
    setTesting(true);
    try {
      await api.post("/settings/push/test");
      success("Test notification sent.");
    } catch (err) {
      error(apiError(err));
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card>
      <CardHeader title="Push (Firebase)" subtitle="Firebase Cloud Messaging configuration." />
      {loading ? (
        <TableSkeleton rows={4} cols={2} />
      ) : (
        <form onSubmit={save} className="grid gap-4 p-5">
          <div className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700">
            Paste your Firebase service account JSON. If not configured, no push notifications are sent (and nothing
            breaks).
          </div>

          <Field label="Project ID">
            <Input value={form.project_id} onChange={(e) => set("project_id", e.target.value)} />
          </Field>

          <Field
            label="Service Account JSON"
            hint={
              hasServiceAccount
                ? "A service account is already configured. Leave blank to keep it."
                : "Paste the full JSON downloaded from Firebase."
            }
          >
            <Textarea
              className="min-h-[160px] font-mono text-xs"
              value={form.service_account_json}
              onChange={(e) => set("service_account_json", e.target.value)}
              placeholder={hasServiceAccount ? "{ … } (unchanged)" : '{ "type": "service_account", … }'}
            />
          </Field>

          <Field
            label="Legacy Server Key"
            hint={hasServerKey ? "A server key is already configured. Leave blank to keep it." : "Optional legacy FCM server key."}
          >
            <Input
              type="password"
              value={form.server_key}
              onChange={(e) => set("server_key", e.target.value)}
              placeholder={hasServerKey ? "•••• (unchanged)" : ""}
            />
          </Field>

          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 text-sm text-ink-600">
              <input
                type="checkbox"
                className="rounded"
                checked={form.notify_new_lead}
                onChange={(e) => set("notify_new_lead", e.target.checked)}
              />
              Notify on new lead
            </label>
            <label className="flex items-center gap-2 text-sm text-ink-600">
              <input
                type="checkbox"
                className="rounded"
                checked={form.notify_approvals}
                onChange={(e) => set("notify_approvals", e.target.checked)}
              />
              Notify on approvals
            </label>
            <label className="flex items-center gap-2 text-sm text-ink-600">
              <input
                type="checkbox"
                className="rounded"
                checked={form.is_active}
                onChange={(e) => set("is_active", e.target.checked)}
              />
              Push active
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" loading={testing} onClick={sendTest}>
              <Bell size={14} /> Send Test
            </Button>
            <Button type="submit" loading={saving}>
              <Save size={14} /> Save Push Settings
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}

/* -------------------------------------------------------- ID Card Template */

interface TemplateData {
  orientation: "portrait" | "landscape";
  primary_color: string;
  secondary_color: string;
  text_color: string;
  show_photo: boolean;
  show_qr: boolean;
  show_logo: boolean;
  fields: string[];
  footer_note: string | null;
  available_fields: string[];
}

function TemplateTab() {
  const { success, error } = useToast();
  const { data, loading, reload } = useFetch(
    async () => (await api.get("/settings/id-card-template")).data.data as Record<string, unknown>,
    []
  );

  const [form, setForm] = useState({
    orientation: "portrait" as "portrait" | "landscape",
    primary_color: "#2563eb",
    secondary_color: "#1e40af",
    text_color: "#111827",
    show_photo: true,
    show_qr: true,
    show_logo: true,
    fields: [] as string[],
    footer_note: "",
  });
  const [available, setAvailable] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  const set = (k: string, v: string | boolean | string[]) => setForm((f) => ({ ...f, [k]: v }));

  if (data && !loaded) {
    const t = data as unknown as TemplateData;
    setForm({
      orientation: t.orientation ?? "portrait",
      primary_color: t.primary_color ?? "#2563eb",
      secondary_color: t.secondary_color ?? "#1e40af",
      text_color: t.text_color ?? "#111827",
      show_photo: Boolean(t.show_photo),
      show_qr: Boolean(t.show_qr),
      show_logo: Boolean(t.show_logo),
      fields: Array.isArray(t.fields) ? t.fields : [],
      footer_note: t.footer_note ?? "",
    });
    setAvailable(Array.isArray(t.available_fields) ? t.available_fields : []);
    setLoaded(true);
  }

  const toggleField = (f: string) => {
    setForm((prev) => ({
      ...prev,
      fields: prev.fields.includes(f) ? prev.fields.filter((x) => x !== f) : [...prev.fields, f],
    }));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/settings/id-card-template", {
        orientation: form.orientation,
        primary_color: form.primary_color,
        secondary_color: form.secondary_color,
        text_color: form.text_color,
        show_photo: form.show_photo,
        show_qr: form.show_qr,
        show_logo: form.show_logo,
        fields: form.fields,
        footer_note: form.footer_note,
      });
      success("ID card template saved.");
      reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader title="ID Card Template" subtitle="Customise the look of generated ID cards." />
      {loading ? (
        <TableSkeleton rows={4} cols={2} />
      ) : (
        <form onSubmit={save} className="grid gap-5 p-5 lg:grid-cols-2">
          <div className="space-y-4">
            <Field label="Orientation">
              <Select
                value={form.orientation}
                onChange={(e) => set("orientation", e.target.value as "portrait" | "landscape")}
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </Select>
            </Field>

            <div className="grid grid-cols-3 gap-3">
              <Field label="Primary">
                <Input type="color" className="h-10 p-1" value={form.primary_color} onChange={(e) => set("primary_color", e.target.value)} />
              </Field>
              <Field label="Secondary">
                <Input type="color" className="h-10 p-1" value={form.secondary_color} onChange={(e) => set("secondary_color", e.target.value)} />
              </Field>
              <Field label="Text">
                <Input type="color" className="h-10 p-1" value={form.text_color} onChange={(e) => set("text_color", e.target.value)} />
              </Field>
            </div>

            <Field label="Footer Note">
              <Input value={form.footer_note} onChange={(e) => set("footer_note", e.target.value)} />
            </Field>

            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 text-sm text-ink-600">
                <input type="checkbox" className="rounded" checked={form.show_photo} onChange={(e) => set("show_photo", e.target.checked)} />
                Show photo
              </label>
              <label className="flex items-center gap-2 text-sm text-ink-600">
                <input type="checkbox" className="rounded" checked={form.show_qr} onChange={(e) => set("show_qr", e.target.checked)} />
                Show QR code
              </label>
              <label className="flex items-center gap-2 text-sm text-ink-600">
                <input type="checkbox" className="rounded" checked={form.show_logo} onChange={(e) => set("show_logo", e.target.checked)} />
                Show company logo
              </label>
            </div>

            <Field label="Fields" hint="Choose which detail rows appear on the card.">
              <div className="flex flex-wrap gap-2">
                {available.length === 0 ? (
                  <p className="text-sm text-ink-400">No fields available.</p>
                ) : (
                  available.map((f) => {
                    const active = form.fields.includes(f);
                    return (
                      <button
                        type="button"
                        key={f}
                        onClick={() => toggleField(f)}
                        className={
                          "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm transition " +
                          (active
                            ? "border-brand-500 bg-brand-50 text-brand-700"
                            : "border-[var(--border)] text-ink-600 hover:bg-ink-50")
                        }
                      >
                        {active && <CheckCircle2 size={13} />}
                        {f.replace(/_/g, " ")}
                      </button>
                    );
                  })
                )}
              </div>
            </Field>
          </div>

          {/* Live preview swatch */}
          <div className="space-y-3">
            <p className="text-sm font-medium text-ink-700">Preview</p>
            <div className="overflow-hidden rounded-xl border border-ink-200" style={{ color: form.text_color }}>
              <div className="px-4 py-3 text-sm font-semibold text-white" style={{ backgroundColor: form.primary_color }}>
                Company Name
              </div>
              <div className="px-4 py-4">
                <p className="font-bold" style={{ color: form.primary_color }}>
                  Employee Name
                </p>
                <p className="font-mono text-xs" style={{ color: form.secondary_color }}>
                  EMP-0001
                </p>
                <p className="mt-2 text-sm">Sample text in the chosen text colour.</p>
              </div>
              <div className="px-4 py-2 text-center text-xs text-white" style={{ backgroundColor: form.secondary_color }}>
                {form.footer_note || "Footer note"}
              </div>
            </div>
            <div className="flex gap-2">
              {([
                ["Primary", form.primary_color],
                ["Secondary", form.secondary_color],
                ["Text", form.text_color],
              ] as const).map(([label, color]) => (
                <div key={label} className="flex items-center gap-2 text-xs text-ink-500">
                  <span className="size-5 rounded border border-ink-200" style={{ backgroundColor: color }} />
                  {label}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end lg:col-span-2">
            <Button type="submit" loading={saving}>
              <Save size={14} /> Save Template
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
