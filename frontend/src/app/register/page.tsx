"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { API_URL } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { MapPin, CheckCircle2, Copy, ImagePlus } from "lucide-react";
import { Logo } from "@/components/Logo";

export default function RegisterPage() {
  const router = useRouter();
  const { success, error } = useToast();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [done, setDone] = useState<{ company_code: string; identifier: string } | null>(null);
  const [form, setForm] = useState({
    name: "", contact_person: "", mobile: "", email: "", address: "",
    gst_number: "", industry: "", employee_strength: "",
    latitude: "", longitude: "",
  });
  const [logo, setLogo] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const onLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setLogo(f);
    setLogoPreview(f ? URL.createObjectURL(f) : null);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return error("Geolocation not supported.");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        set("latitude", String(pos.coords.latitude));
        set("longitude", String(pos.coords.longitude));
        success("Location captured.");
      },
      () => error("Could not get location.")
    );
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      // Multipart so an optional company logo can be uploaded at registration.
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== "" && v !== null) fd.append(k, v as string);
      });
      if (logo) fd.append("logo", logo);

      const res = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data.errors ?? {});
        error(data.message ?? "Registration failed.");
        return;
      }
      setDone({ company_code: data.data.company.company_code, identifier: data.data.login_identifier });
      success("Company registered!");
    } catch {
      error("Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="min-h-screen grid place-items-center p-6 gradient-mesh">
        <div className="card max-w-md w-full p-8 text-center animate-rise">
          <div className="size-14 rounded-2xl bg-emerald-50 text-emerald-600 grid place-items-center mx-auto mb-4">
            <CheckCircle2 size={28} />
          </div>
          <h2 className="text-xl font-bold text-ink-900">You&apos;re all set!</h2>
          <p className="text-ink-500 mt-1">Save your Company ID — you&apos;ll use it to sign in.</p>
          <div className="mt-6 rounded-xl bg-ink-50 border border-[var(--border)] p-4 flex items-center justify-between">
            <div className="text-left">
              <p className="text-xs text-ink-400">Company ID</p>
              <p className="font-mono font-bold text-lg text-ink-900">{done.company_code}</p>
            </div>
            <button
              className="btn-ghost"
              onClick={() => { navigator.clipboard.writeText(done.company_code); success("Copied!"); }}
            >
              <Copy size={16} />
            </button>
          </div>
          <Button className="w-full mt-6" onClick={() => router.push("/admin/login")}>
            Continue to sign in
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 py-12 bg-[var(--bg)]">
      <div className="w-full max-w-2xl">
        <div className="flex items-center mb-8 justify-center">
          <Logo href="/" height={58} />
        </div>
        <div className="card p-8">
          <h2 className="text-2xl font-bold text-ink-900">Register your company</h2>
          <p className="text-ink-500 mt-1 mb-6">Start a 14-day free trial. No card required.</p>
          <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
            <Field label="Company Name" error={errors.name?.[0]}>
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} required />
            </Field>
            <Field label="Contact Person" error={errors.contact_person?.[0]}>
              <Input value={form.contact_person} onChange={(e) => set("contact_person", e.target.value)} required />
            </Field>
            <Field label="Email" error={errors.email?.[0]}>
              <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required />
            </Field>
            <Field label="Mobile" error={errors.mobile?.[0]}>
              <Input value={form.mobile} onChange={(e) => set("mobile", e.target.value)} required />
            </Field>
            <Field label="Industry" error={errors.industry?.[0]}>
              <Input value={form.industry} onChange={(e) => set("industry", e.target.value)} />
            </Field>
            <Field label="Employee Strength" error={errors.employee_strength?.[0]}>
              <Input type="number" value={form.employee_strength} onChange={(e) => set("employee_strength", e.target.value)} />
            </Field>
            <Field label="GST Number" error={errors.gst_number?.[0]}>
              <Input value={form.gst_number} onChange={(e) => set("gst_number", e.target.value)} />
            </Field>
            <Field label="Location">
              <Button type="button" variant="outline" className="w-full" onClick={useMyLocation}>
                <MapPin size={16} /> {form.latitude ? "Captured ✓" : "Use my location"}
              </Button>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Company Logo" error={errors.logo?.[0]} hint="Optional — appears on ID cards, payslips and your portal.">
                <div className="flex items-center gap-3">
                  <div className="size-14 rounded-xl border border-[var(--border)] bg-ink-50 grid place-items-center overflow-hidden shrink-0">
                    {logoPreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logoPreview} alt="logo preview" className="size-full object-contain" />
                    ) : (
                      <ImagePlus size={20} className="text-ink-400" />
                    )}
                  </div>
                  <label className="btn-outline cursor-pointer">
                    {logo ? "Change logo" : "Upload logo"}
                    <input type="file" accept="image/*" className="hidden" onChange={onLogo} />
                  </label>
                </div>
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Address" error={errors.address?.[0]}>
                <Input value={form.address} onChange={(e) => set("address", e.target.value)} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" loading={loading} className="w-full">Create company & start trial</Button>
            </div>
          </form>
          <p className="mt-6 text-center text-sm text-ink-500">
            Already registered?{" "}
            <Link href="/admin/login" className="font-semibold text-brand-600 hover:text-brand-700">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
