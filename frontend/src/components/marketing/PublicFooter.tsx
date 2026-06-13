"use client";

import Link from "next/link";
import { Logo } from "@/components/Logo";
import { useSite } from "@/lib/site";
import { Mail, Phone, MessageCircle, MapPin, Clock, ArrowRight } from "lucide-react";

// Brand glyphs as inline SVG paths (this lucide build no longer ships brand icons).
const SOCIAL_ICONS: { key: string; label: string; path: string }[] = [
  { key: "facebook", label: "Facebook", path: "M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07c0 6 4.39 10.97 10.13 11.85v-8.38H7.08v-3.47h3.05V9.41c0-3.02 1.79-4.7 4.53-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.88v2.26h3.32l-.53 3.47h-2.79v8.38C19.61 23.04 24 18.07 24 12.07z" },
  { key: "twitter", label: "X", path: "M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.41l-5.8-7.58-6.64 7.58H.46l8.6-9.83L0 1.15h7.6l5.24 6.93 6.06-6.93Zm-1.29 19.5h2.04L6.49 3.24H4.3L17.61 20.65Z" },
  { key: "linkedin", label: "LinkedIn", path: "M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.8 0 0 .78 0 1.74v20.52C0 23.22.8 24 1.77 24h20.45c.98 0 1.78-.78 1.78-1.74V1.74C24 .78 23.2 0 22.22 0z" },
  { key: "instagram", label: "Instagram", path: "M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41-.56-.22-.96-.48-1.38-.9-.42-.42-.68-.82-.9-1.38-.16-.42-.36-1.06-.41-2.23-.06-1.27-.07-1.65-.07-4.85s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16zm0 1.62c-3.15 0-3.52.01-4.76.07-.99.05-1.53.21-1.89.35-.48.18-.82.4-1.18.76-.36.36-.58.7-.76 1.18-.14.36-.3.9-.35 1.89-.06 1.24-.07 1.61-.07 4.76s.01 3.52.07 4.76c.05.99.21 1.53.35 1.89.18.48.4.82.76 1.18.36.36.7.58 1.18.76.36.14.9.3 1.89.35 1.24.06 1.61.07 4.76.07s3.52-.01 4.76-.07c.99-.05 1.53-.21 1.89-.35.48-.18.82-.4 1.18-.76.36-.36.58-.7.76-1.18.14-.36.3-.9.35-1.89.06-1.24.07-1.61.07-4.76s-.01-3.52-.07-4.76c-.05-.99-.21-1.53-.35-1.89-.18-.48-.4-.82-.76-1.18-.36-.36-.7-.58-1.18-.76-.36-.14-.9-.3-1.89-.35-1.24-.06-1.61-.07-4.76-.07zm0 2.76a5.46 5.46 0 1 1 0 10.92 5.46 5.46 0 0 1 0-10.92zm0 9a3.54 3.54 0 1 0 0-7.08 3.54 3.54 0 0 0 0 7.08zm5.68-9.15a1.28 1.28 0 1 1-2.55 0 1.28 1.28 0 0 1 2.55 0z" },
  { key: "youtube", label: "YouTube", path: "M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.2 31.5 31.5 0 0 0 0 12a31.5 31.5 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.5 31.5 0 0 0 24 12a31.5 31.5 0 0 0-.5-5.8zM9.6 15.6V8.4l6.27 3.6-6.27 3.6z" },
];

export function PublicFooter() {
  const site = useSite();
  const year = new Date().getFullYear();

  const name = site.site_name || "WorkForcePro";
  const about =
    site.footer_about ||
    "The all-in-one HRMS platform — attendance, leave, payroll, projects and more, built for modern teams.";
  const email = site.contact_email || "sandipspeakstoyou@gmail.com";
  const phone = site.contact_phone || "+919123862657";
  const whatsapp = site.whatsapp_number || "";
  const address = site.address || "";
  const hours = site.business_hours || "";
  const copyright = site.copyright_text || `${name}. All rights reserved.`;
  const social = site.social ?? {};
  const footerLinks = site.footer_links ?? [];

  const activeSocials = SOCIAL_ICONS.filter((s) => social[s.key]);

  const whatsappHref = whatsapp
    ? `https://wa.me/${whatsapp.replace(/[^\d]/g, "")}`
    : "";

  return (
    <footer className="bg-ink-950 text-white/70">
      {/* CTA band */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-16">
        <div className="gradient-mesh rounded-3xl px-6 sm:px-12 py-12 sm:py-16 relative overflow-hidden border border-white/10 shadow-[0_30px_80px_-30px_rgba(79,70,229,0.5)]">
          <div className="pointer-events-none absolute -top-20 right-10 size-72 rounded-full bg-brand-500/25 blur-3xl animate-glow" />
          <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
                Ready to modernise your workplace?
              </h2>
              <p className="mt-3 text-white/70 text-lg">
                Join the teams running attendance, leave, payroll and projects on one elegant platform.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <Link href="/register" className="btn-primary text-base px-6 py-3">
                Start free trial <ArrowRight size={18} />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-base font-semibold text-white border border-white/20 bg-white/5 backdrop-blur transition-all duration-150 hover:bg-white/10 hover:-translate-y-px"
              >
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
        {/* Brand column */}
        <div className="lg:col-span-2">
          <Logo onDark height={48} href="/" />
          <p className="mt-4 text-sm leading-relaxed text-white/50 max-w-sm">{about}</p>
          {activeSocials.length > 0 && (
            <div className="mt-6 flex items-center gap-2.5">
              {activeSocials.map(({ key, path, label }) => (
                <a
                  key={key}
                  href={social[key]}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="size-9 grid place-items-center rounded-xl bg-white/5 border border-white/10 text-white/60 transition-all duration-200 hover:text-white hover:bg-brand-600 hover:border-brand-500 hover:-translate-y-0.5"
                >
                  <svg viewBox="0 0 24 24" width={17} height={17} fill="currentColor" aria-hidden="true"><path d={path} /></svg>
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Product */}
        <div>
          <h4 className="text-white font-semibold mb-4 text-sm tracking-wide">Product</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/#features" className="text-white/55 hover:text-white transition-colors">Features</Link></li>
            <li><Link href="/#pricing" className="text-white/55 hover:text-white transition-colors">Pricing</Link></li>
            <li><Link href="/admin/login" className="text-white/55 hover:text-white transition-colors">Sign in</Link></li>
            <li><Link href="/register" className="text-white/55 hover:text-white transition-colors">Register</Link></li>
          </ul>
        </div>

        {/* Company */}
        <div>
          <h4 className="text-white font-semibold mb-4 text-sm tracking-wide">Company</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/about" className="text-white/55 hover:text-white transition-colors">About</Link></li>
            <li><Link href="/contact" className="text-white/55 hover:text-white transition-colors">Contact</Link></li>
            <li><Link href="/privacy" className="text-white/55 hover:text-white transition-colors">Privacy</Link></li>
            <li><Link href="/terms" className="text-white/55 hover:text-white transition-colors">Terms</Link></li>
          </ul>
          {footerLinks.length > 0 && (
            <ul className="space-y-2.5 text-sm mt-2.5 pt-2.5 border-t border-white/10">
              {footerLinks.map((l) => (
                <li key={`${l.label}-${l.url}`}>
                  <Link href={l.url} className="text-white/55 hover:text-white transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Get in touch */}
        <div>
          <h4 className="text-white font-semibold mb-4 text-sm tracking-wide">Get in touch</h4>
          <ul className="space-y-3 text-sm">
            <li>
              <a href={`mailto:${email}`} className="flex items-start gap-2.5 text-white/55 hover:text-white transition-colors">
                <Mail size={16} className="text-brand-400 mt-0.5 shrink-0" />
                <span className="break-all">{email}</span>
              </a>
            </li>
            <li>
              <a href={`tel:${phone.replace(/\s+/g, "")}`} className="flex items-start gap-2.5 text-white/55 hover:text-white transition-colors">
                <Phone size={16} className="text-brand-400 mt-0.5 shrink-0" />
                <span>{phone}</span>
              </a>
            </li>
            {whatsapp && (
              <li>
                <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2.5 text-white/55 hover:text-white transition-colors">
                  <MessageCircle size={16} className="text-brand-400 mt-0.5 shrink-0" />
                  <span>WhatsApp</span>
                </a>
              </li>
            )}
            {address && (
              <li className="flex items-start gap-2.5 text-white/55">
                <MapPin size={16} className="text-brand-400 mt-0.5 shrink-0" />
                <span>{address}</span>
              </li>
            )}
            {hours && (
              <li className="flex items-start gap-2.5 text-white/55">
                <Clock size={16} className="text-brand-400 mt-0.5 shrink-0" />
                <span>{hours}</span>
              </li>
            )}
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-white/40">
          <p>© {year} {copyright}</p>
          <p className="text-white/35">{site.tagline || "Made for modern workplaces."}</p>
        </div>
      </div>

      {/* Developer credit */}
      <div className="border-t border-white/10 bg-black/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 text-center text-xs text-white/40">
          Designed &amp; Developed by <span className="text-white/70 font-medium">Sandip Debnath</span>
          {" · "}
          <a href="tel:+919123862657" className="hover:text-white">+91 91238 62657</a>
        </div>
      </div>
    </footer>
  );
}
