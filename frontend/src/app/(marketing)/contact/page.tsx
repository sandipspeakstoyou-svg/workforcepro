"use client";

import { useState } from "react";
import { api, apiError } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { Mail, Phone, MapPin, Clock, Send } from "lucide-react";
import { Reveal } from "@/components/marketing/Reveal";
import { useSite } from "@/lib/site";

export default function ContactPage() {
  const { success, error } = useToast();
  const site = useSite();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", company: "", message: "" });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Public enquiry → lands in the CRM as a new enquiry.
      const { data } = await api.post("/enquiries", {
        name: form.name,
        email: form.email,
        phone: form.phone,
        company_name: form.company,
        message: form.message,
        subject: "Website Contact Form",
      });
      success(data.message || "Thanks! We'll get back to you shortly.");
      setForm({ name: "", email: "", phone: "", company: "", message: "" });
    } catch (err) {
      error(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <section className="gradient-mesh text-white relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 left-1/3 size-96 rounded-full bg-brand-500/25 blur-3xl animate-glow" />
        <Reveal>
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-20 text-center relative">
            <h1 className="text-4xl sm:text-5xl font-bold">Contact Us</h1>
            <p className="mt-5 text-lg text-white/70 max-w-2xl mx-auto">
              Questions about plans, onboarding or a demo? Our team is here to help.
            </p>
          </div>
        </Reveal>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 grid lg:grid-cols-[1fr_1.2fr] gap-10">
        <Reveal className="space-y-4">
          {[
            { icon: Mail, label: "Email", value: site.contact_email || "sandipspeakstoyou@gmail.com" },
            { icon: Phone, label: "Phone", value: site.contact_phone || "+919123862657" },
            { icon: MapPin, label: "Office", value: site.address || "Kumaraswamy Layout, Bangalore, Karnataka, India" },
            { icon: Clock, label: "Hours", value: site.business_hours || "Mon–Sat, 9:30 AM – 6:30 PM IST" },
          ].map((c) => (
            <div key={c.label} className="card p-5 flex items-start gap-4">
              <div className="size-11 rounded-xl bg-brand-50 text-brand-600 grid place-items-center shrink-0"><c.icon size={20} /></div>
              <div>
                <p className="text-sm text-ink-500">{c.label}</p>
                <p className="font-medium text-ink-900">{c.value}</p>
              </div>
            </div>
          ))}
        </Reveal>

        <Reveal delay={120} className="card p-7">
          <h2 className="text-xl font-bold text-ink-900">Send us a message</h2>
          <p className="text-ink-500 mt-1 mb-6">Fill in the form and we&apos;ll respond shortly.</p>
          <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
            <Field label="Full Name"><Input value={form.name} onChange={(e) => set("name", e.target.value)} required /></Field>
            <Field label="Email"><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required /></Field>
            <Field label="Phone"><Input value={form.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
            <Field label="Company"><Input value={form.company} onChange={(e) => set("company", e.target.value)} /></Field>
            <div className="sm:col-span-2">
              <Field label="Message"><Textarea value={form.message} onChange={(e) => set("message", e.target.value)} rows={5} required /></Field>
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" loading={loading} className="w-full"><Send size={16} /> Send Message</Button>
            </div>
          </form>
        </Reveal>
      </section>
    </div>
  );
}
