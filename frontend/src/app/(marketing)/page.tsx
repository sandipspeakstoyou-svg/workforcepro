import Link from "next/link";
import {
  Clock, CalendarDays, Wallet, FolderKanban, BarChart3, ShieldCheck,
  MapPin, FileText, Megaphone, Users, ArrowRight, Check, Sparkles, Smartphone,
  UserPlus, Settings2, Rocket, Zap, Globe, Lock, RefreshCw, Headphones,
  TrendingUp, Star, Quote, IdCard,
} from "lucide-react";
import { Reveal } from "@/components/marketing/Reveal";
import { Counter } from "@/components/marketing/Counter";
import { Faq } from "@/components/marketing/Faq";
import { IdCardShowcase } from "@/components/marketing/IdCardShowcase";

const MODULES = [
  { icon: Clock, title: "GPS Attendance", desc: "Geofenced check-in — office, WFH or field, location-verified." },
  { icon: CalendarDays, title: "Leave Management", desc: "Balances, approvals and a shared team calendar." },
  { icon: Wallet, title: "Payroll + Compliance", desc: "Automated payroll with PF, ESIC, PT and instant payslips." },
  { icon: FolderKanban, title: "Projects & Tasks", desc: "Plan, assign and track work across every team." },
  { icon: FileText, title: "Daily Updates", desc: "Structured work reports, reviewed by managers." },
  { icon: BarChart3, title: "Advanced Reports", desc: "Filtered Excel, CSV and PDF exports in one click." },
  { icon: Megaphone, title: "Announcements", desc: "Reach company, department or branch instantly." },
  { icon: Users, title: "Employee Self-Service", desc: "Profiles, payslips and requests in one portal." },
  { icon: IdCard, title: "Digital ID Cards", desc: "QR ID cards — printable, editable, portrait or landscape." },
];

const PLANS = [
  { name: "Starter", price: "₹999", period: "/mo", desc: "Core HR, attendance & leave for small teams.", features: ["Up to 25 employees", "Attendance & Leave", "Employee self-service", "Email support"], featured: false },
  { name: "Growth", price: "₹2,999", period: "/mo", desc: "Adds payroll, compliance & projects.", features: ["Up to 100 employees", "Payroll + PF/ESIC/PT", "Projects, Tasks & Daily Updates", "Advanced reports", "Priority support"], featured: true },
  { name: "Enterprise", price: "₹7,999", period: "/mo", desc: "Everything, with higher limits.", features: ["Up to 1000 employees", "All modules included", "50 branches", "Dedicated support", "30-day trial"], featured: false },
];

const STEPS = [
  { icon: UserPlus, title: "Register your company", desc: "Create your workspace in minutes — name your company and set up your admin account." },
  { icon: Users, title: "Add your team", desc: "Invite employees, organise them into departments and branches with the right roles." },
  { icon: Settings2, title: "Configure modules", desc: "Turn on attendance geofencing, payroll rules, leave policies and compliance settings." },
  { icon: Rocket, title: "Go live", desc: "Your team checks in from the app — payroll, reports and approvals run automatically." },
];

const BENEFITS = [
  { icon: Globe, title: "Multi-tenant by design", desc: "Run multiple companies and branches from one secure, isolated workspace." },
  { icon: Lock, title: "Security first", desc: "Role-based access, company data isolation and secure authentication throughout." },
  { icon: Zap, title: "API-first platform", desc: "Every feature is powered by clean APIs — ready for web, mobile and integrations." },
  { icon: Smartphone, title: "Mobile ready", desc: "Flutter-ready APIs put attendance, payslips and updates in every pocket." },
  { icon: RefreshCw, title: "Automation built-in", desc: "Payroll, compliance and reporting run on autopilot so your team doesn't have to." },
  { icon: Headphones, title: "Real human support", desc: "From email to dedicated contacts, we help you onboard and scale with confidence." },
];

const TESTIMONIALS = [
  { initials: "RK", name: "Rohit Kulkarni", role: "Founder, BrightEdge Services", quote: "We replaced three separate tools with WorkForcePro. GPS attendance for our field staff alone paid for the whole platform." },
  { initials: "SM", name: "Sneha Menon", role: "HR Head,Nimbus Retail", quote: "Payroll with PF, ESIC and PT used to take days. Now it's a few clicks and every payslip is ready instantly." },
  { initials: "AV", name: "Arjun Verma", role: "Operations Director, Crestline Logistics", quote: "Multi-branch reporting and the CRM pipeline give us visibility we never had before. It just works." },
];

export default function LandingPage() {
  return (
    <div>
      {/* ============================= Hero ============================= */}
      <section className="relative overflow-hidden bg-white">
        {/* Soft ambient background */}
        <div className="pointer-events-none absolute inset-0 -z-0">
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 size-[680px] rounded-full bg-brand-500/10 blur-3xl" />
          <div className="absolute top-24 -left-20 size-72 rounded-full bg-violet-500/10 blur-3xl animate-float-slow" />
          <div className="absolute top-40 -right-16 size-72 rounded-full bg-emerald-400/10 blur-3xl animate-float" />
          <div className="absolute inset-0 opacity-[0.4]" style={{ backgroundImage: "radial-gradient(#e2e8f0 1px, transparent 1px)", backgroundSize: "22px 22px", maskImage: "radial-gradient(ellipse 70% 55% at 50% 30%, #000 40%, transparent 75%)" }} />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-16 pb-10 lg:pt-24 text-center animate-rise">
          <div className="inline-flex items-center gap-2 rounded-full bg-white border border-[var(--border)] shadow-sm px-3.5 py-1.5 text-xs font-medium text-ink-600 mb-7">
            <span className="size-1.5 rounded-full bg-emerald-500" /> HRMS + Office CRM, all in one
            <span className="text-ink-300">·</span>
            <span className="text-brand-600 font-semibold inline-flex items-center gap-1"><Sparkles size={12} /> New</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[64px] font-extrabold leading-[1.05] tracking-tight text-ink-900">
            Manage your people,<br className="hidden sm:block" /> payroll &amp; projects in{" "}
            <span className="relative whitespace-nowrap">
              <span className="bg-gradient-to-r from-brand-600 via-violet-600 to-emerald-500 bg-clip-text text-transparent">one place</span>
              <svg className="absolute -bottom-2 left-0 w-full" height="10" viewBox="0 0 200 10" preserveAspectRatio="none"><path d="M2 7 Q 100 1 198 7" stroke="#6366f1" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.5"/></svg>
            </span>
          </h1>

          <p className="mt-6 text-lg text-ink-500 max-w-2xl mx-auto">
            Attendance with GPS, leave, payroll &amp; compliance, projects, a sales CRM, ID cards and more —
            a premium, multi-company platform ready for web and mobile.
          </p>

          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/register" className="btn-primary text-base px-7 py-3.5">Start free trial <ArrowRight size={18} /></Link>
            <Link href="/#features" className="btn-outline text-base px-7 py-3.5">Explore features</Link>
          </div>
          <div className="mt-6 flex items-center justify-center gap-6 text-sm text-ink-400">
            <span className="flex items-center gap-1.5"><Check size={16} className="text-emerald-500" /> 14-day free trial</span>
            <span className="flex items-center gap-1.5"><Check size={16} className="text-emerald-500" /> No card required</span>
          </div>
        </div>

        {/* Dashboard mockup */}
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pb-20 lg:pb-28">
          <div className="relative animate-rise">
            {/* floating chips */}
            <div className="hidden md:flex absolute -left-4 top-24 z-20 items-center gap-2 bg-white rounded-xl shadow-lg border border-[var(--border)] px-3 py-2 animate-float">
              <span className="size-7 rounded-lg bg-emerald-50 text-emerald-600 grid place-items-center"><Clock size={15} /></span>
              <div className="text-left"><p className="text-[11px] text-ink-400 leading-none">Checked in</p><p className="text-xs font-semibold text-ink-800">On time · Office</p></div>
            </div>
            <div className="hidden md:flex absolute -right-4 top-40 z-20 items-center gap-2 bg-white rounded-xl shadow-lg border border-[var(--border)] px-3 py-2 animate-float-slow">
              <span className="size-7 rounded-lg bg-brand-50 text-brand-600 grid place-items-center"><Wallet size={15} /></span>
              <div className="text-left"><p className="text-[11px] text-ink-400 leading-none">Payroll</p><p className="text-xs font-semibold text-ink-800">₹12.4L processed</p></div>
            </div>

            {/* browser window */}
            <div className="animate-tilt-in rounded-2xl border border-[var(--border)] bg-white shadow-[0_30px_80px_-30px_rgba(15,23,42,0.35)] overflow-hidden">
              <div className="flex items-center gap-2 px-4 h-10 bg-ink-50 border-b border-[var(--border)]">
                <span className="size-3 rounded-full bg-rose-400" /><span className="size-3 rounded-full bg-amber-400" /><span className="size-3 rounded-full bg-emerald-400" />
                <div className="ml-3 flex-1 max-w-xs h-5 rounded-md bg-white border border-[var(--border)] text-[10px] text-ink-400 flex items-center px-2">app.workforcepro.com/dashboard</div>
              </div>
              <div className="flex">
                {/* mini sidebar */}
                <div className="hidden sm:flex flex-col gap-1.5 w-44 shrink-0 gradient-mesh p-3">
                  <div className="h-7 rounded-lg bg-white/90 mb-2 w-28" />
                  {["Dashboard", "Employees", "Attendance", "Payroll", "CRM / Leads", "Reports"].map((l, i) => (
                    <div key={l} className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[11px] ${i === 0 ? "bg-white/15 text-white" : "text-white/55"}`}>
                      <span className={`size-2 rounded-full ${i === 0 ? "bg-brand-300" : "bg-white/30"}`} /> {l}
                    </div>
                  ))}
                </div>
                {/* main */}
                <div className="flex-1 p-4 sm:p-5 bg-ink-50/40">
                  <div className="flex items-center justify-between mb-4">
                    <div><div className="h-4 w-40 rounded bg-ink-200/80" /><div className="h-2.5 w-24 rounded bg-ink-100 mt-2" /></div>
                    <div className="size-8 rounded-full bg-gradient-to-br from-brand-400 to-brand-600" />
                  </div>
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    {[
                      { label: "Employees", val: "248", box: "bg-brand-50 text-brand-600", Icon: Users },
                      { label: "Present today", val: "212", box: "bg-emerald-50 text-emerald-600", Icon: Clock },
                      { label: "Net payroll", val: "₹12.4L", box: "bg-violet-50 text-violet-600", Icon: Wallet },
                    ].map(({ label, val, box, Icon }) => (
                      <div key={label} className="card p-3.5">
                        <span className={`size-8 rounded-lg grid place-items-center mb-2 ${box}`}><Icon size={16} /></span>
                        <p className="text-[10px] text-ink-400">{label}</p>
                        <p className="text-lg font-bold text-ink-900 leading-tight">{val}</p>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                    <div className="card p-4 lg:col-span-2">
                      <div className="flex items-center justify-between mb-3"><div className="h-3 w-28 rounded bg-ink-200/70" /><BarChart3 size={15} className="text-ink-300" /></div>
                      <div className="flex items-end gap-2 h-28">
                        {[45, 70, 55, 85, 60, 95, 75, 50, 80, 65, 90, 72].map((h, i) => (
                          <div key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-brand-500 to-violet-400" style={{ height: `${h}%`, opacity: 0.45 + (h / 200) }} />
                        ))}
                      </div>
                    </div>
                    <div className="card p-4">
                      <div className="h-3 w-20 rounded bg-ink-200/70 mb-3" />
                      {[
                        { n: "AV", g: "from-emerald-400 to-emerald-600" },
                        { n: "SK", g: "from-brand-400 to-brand-600" },
                        { n: "RP", g: "from-violet-400 to-violet-600" },
                        { n: "MJ", g: "from-amber-400 to-amber-600" },
                      ].map(({ n, g }) => (
                        <div key={n} className="flex items-center gap-2 mb-2.5">
                          <span className={`size-7 rounded-full grid place-items-center text-[10px] font-bold text-white bg-gradient-to-br ${g}`}>{n}</span>
                          <div className="flex-1"><div className="h-2 w-20 rounded bg-ink-200/70" /><div className="h-1.5 w-12 rounded bg-ink-100 mt-1.5" /></div>
                          <span className="size-2 rounded-full bg-emerald-400" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== Trusted-by logos marquee ===================== */}
      <section className="border-b border-[var(--border)] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-ink-400 mb-6">
            Trusted by modern teams across India
          </p>
          <div className="marquee-mask overflow-hidden">
            <div className="flex w-max animate-marquee gap-12">
              {[...Array(2)].map((_, dup) => (
                <div key={dup} className="flex items-center gap-12 shrink-0" aria-hidden={dup === 1}>
                  {["BrightEdge", "Nimbus Retail", "Crestline", "Vanta Labs", "Northwind", "Apex Field", "Lumina Works", "Orbit HR"].map((name) => (
                    <span key={name} className="text-xl sm:text-2xl font-bold text-ink-300 whitespace-nowrap select-none">
                      {name}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===================== Quick stat band ===================== */}
      <section className="border-b border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[["12+", "Integrated modules"], ["100%", "API-first"], ["GPS", "Geofenced attendance"], ["PF·ESIC·PT", "Built-in compliance"]].map(([a, b]) => (
            <div key={b}>
              <p className="text-3xl font-bold text-ink-900">{a}</p>
              <p className="text-sm text-ink-500 mt-1">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============================= Features ============================= */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-brand-600 font-semibold">Everything you need</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-ink-900 mt-2">One platform for your whole team</h2>
            <p className="text-ink-500 mt-4">From the front desk to the finance team, WorkForcePro replaces a dozen tools with one elegant system.</p>
          </div>
        </Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {MODULES.map((m, i) => (
            <Reveal key={m.title} variant="zoom" delay={(i % 4) * 80}>
              <div className="card p-6 h-full hover:-translate-y-1 hover:shadow-[var(--shadow-glow)] transition-all duration-300">
                <div className="size-12 rounded-2xl bg-gradient-to-br from-brand-500/10 to-brand-600/5 text-brand-600 grid place-items-center mb-4">
                  <m.icon size={24} />
                </div>
                <h3 className="font-semibold text-ink-900">{m.title}</h3>
                <p className="text-sm text-ink-500 mt-1.5 leading-relaxed">{m.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ============================= How it works ============================= */}
      <section className="bg-ink-50/60 border-y border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
          <Reveal>
            <div className="text-center max-w-2xl mx-auto mb-14">
              <p className="text-brand-600 font-semibold">How it works</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-ink-900 mt-2">Up and running in four steps</h2>
              <p className="text-ink-500 mt-4">No lengthy setup, no consultants. Launch your workforce platform the same day.</p>
            </div>
          </Reveal>
          <div className="relative grid md:grid-cols-4 gap-6">
            {/* Connector line on desktop */}
            <div className="hidden md:block absolute top-9 left-[12.5%] right-[12.5%] h-px bg-gradient-to-r from-brand-200 via-brand-300 to-emerald-300" />
            {STEPS.map((s, i) => (
              <Reveal key={s.title} variant="up" delay={i * 120}>
                <div className="relative text-center">
                  <div className="relative z-10 size-[72px] rounded-2xl bg-white border border-[var(--border)] shadow-[var(--shadow-soft)] grid place-items-center mx-auto mb-5 text-brand-600">
                    <s.icon size={28} />
                    <span className="absolute -top-2 -right-2 size-7 rounded-full bg-brand-600 text-white text-xs font-bold grid place-items-center">
                      {i + 1}
                    </span>
                  </div>
                  <h3 className="font-semibold text-ink-900">{s.title}</h3>
                  <p className="text-sm text-ink-500 mt-2 leading-relaxed">{s.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============================= Module deep-dive ============================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20 space-y-20">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-brand-600 font-semibold">A closer look</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-ink-900 mt-2">Powerful where it matters most</h2>
            <p className="text-ink-500 mt-4">Three of the modules teams love the most — built to feel effortless.</p>
          </div>
        </Reveal>

        {/* Row 1: GPS Attendance */}
        <div className="grid lg:grid-cols-2 gap-10 items-center">
            <Reveal variant="left">
              <div className="size-12 rounded-2xl bg-emerald-50 text-emerald-600 grid place-items-center mb-4"><MapPin size={24} /></div>
              <h3 className="text-2xl font-bold text-ink-900">GPS Attendance</h3>
              <p className="text-ink-500 mt-3 leading-relaxed">Know exactly when and where your team clocks in — without manual registers or trust gaps.</p>
              <ul className="mt-6 space-y-3 text-sm text-ink-700">
                {["Geofenced office, WFH and field-visit detection", "One-tap check-in / check-out from mobile", "Live map view of field staff locations", "Automatic late and overtime flags"].map((f) => (
                  <li key={f} className="flex items-start gap-2.5"><Check size={18} className="text-emerald-500 mt-0.5 shrink-0" /> {f}</li>
                ))}
              </ul>
            </Reveal>
            {/* Mock UI preview */}
            <Reveal variant="right" delay={120} className="card p-6 bg-gradient-to-br from-ink-50 to-white">
              <div className="flex items-center justify-between mb-5">
                <p className="font-semibold text-ink-900 text-sm">Today&apos;s Attendance</p>
                <span className="badge bg-emerald-50 text-emerald-600">Live</span>
              </div>
              <div className="grid grid-cols-3 gap-3 mb-5">
                {[["Present", "142"], ["On field", "37"], ["Late", "6"]].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-white border border-[var(--border)] p-3 text-center">
                    <p className="text-xl font-bold text-ink-900">{v}</p>
                    <p className="text-[11px] text-ink-400 mt-0.5">{k}</p>
                  </div>
                ))}
              </div>
              <div className="space-y-2.5">
                {[["AK", "Anita K.", "Office · 09:02", "emerald"], ["RP", "Ravi P.", "Field · 09:14", "brand"], ["SJ", "Sara J.", "WFH · 09:31", "violet"]].map(([init, name, meta, tone]) => (
                  <div key={name} className="flex items-center gap-3 rounded-xl bg-white border border-[var(--border)] px-3 py-2.5">
                    <span className={`size-8 rounded-full grid place-items-center text-xs font-bold ${tone === "emerald" ? "bg-emerald-50 text-emerald-600" : tone === "brand" ? "bg-brand-50 text-brand-600" : "bg-violet-50 text-violet-600"}`}>{init}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-ink-900 truncate">{name}</p>
                      <p className="text-[11px] text-ink-400">{meta}</p>
                    </div>
                    <Check size={16} className="text-emerald-500" />
                  </div>
                ))}
              </div>
            </Reveal>
          </div>

        {/* Row 2: Payroll & Compliance (reversed) */}
        <div className="grid lg:grid-cols-2 gap-10 items-center">
            <Reveal variant="right" className="lg:order-2">
              <div className="size-12 rounded-2xl bg-brand-50 text-brand-600 grid place-items-center mb-4"><Wallet size={24} /></div>
              <h3 className="text-2xl font-bold text-ink-900">Payroll &amp; Compliance</h3>
              <p className="text-ink-500 mt-3 leading-relaxed">Run accurate payroll with statutory deductions handled automatically — and payslips ready instantly.</p>
              <ul className="mt-6 space-y-3 text-sm text-ink-700">
                {["Automated PF, ESIC and Professional Tax", "Attendance-linked salary calculation", "One-click PDF payslip generation", "Compliance-ready statutory reports"].map((f) => (
                  <li key={f} className="flex items-start gap-2.5"><Check size={18} className="text-brand-500 mt-0.5 shrink-0" /> {f}</li>
                ))}
              </ul>
            </Reveal>
            <Reveal variant="left" delay={120} className="card p-6 bg-gradient-to-br from-brand-50/60 to-white lg:order-1">
              <div className="flex items-center justify-between mb-5">
                <p className="font-semibold text-ink-900 text-sm">June 2026 Payroll</p>
                <span className="badge bg-brand-50 text-brand-600">Ready</span>
              </div>
              <div className="rounded-xl bg-white border border-[var(--border)] p-4 mb-4">
                <p className="text-xs text-ink-400">Net payable</p>
                <p className="text-2xl font-bold text-ink-900 mt-1">₹ 48,72,500</p>
                <div className="mt-3 flex gap-2 flex-wrap">
                  {[["PF", "₹2.1L"], ["ESIC", "₹0.6L"], ["PT", "₹0.4L"]].map(([k, v]) => (
                    <span key={k} className="badge bg-ink-100 text-ink-600">{k} {v}</span>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                {[["Engineering", "₹18.4L", "62%"], ["Sales", "₹14.2L", "78%"], ["Operations", "₹9.8L", "44%"]].map(([dept, amt, bar]) => (
                  <div key={dept} className="rounded-xl bg-white border border-[var(--border)] px-3 py-2.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-ink-700">{dept}</span>
                      <span className="text-ink-900 font-semibold">{amt}</span>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-ink-100 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700" style={{ width: bar }} />
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>

        {/* Row 3: CRM & Leads */}
        <div className="grid lg:grid-cols-2 gap-10 items-center">
            <Reveal variant="left">
              <div className="size-12 rounded-2xl bg-violet-50 text-violet-600 grid place-items-center mb-4"><TrendingUp size={24} /></div>
              <h3 className="text-2xl font-bold text-ink-900">CRM &amp; Leads</h3>
              <p className="text-ink-500 mt-3 leading-relaxed">Track every lead through a clear, visual pipeline — from first contact to closed-won.</p>
              <ul className="mt-6 space-y-3 text-sm text-ink-700">
                {["8-stage visual sales pipeline", "Assign leads to reps and track follow-ups", "Activity timeline and conversion stats", "Field-team leads tied to GPS visits"].map((f) => (
                  <li key={f} className="flex items-start gap-2.5"><Check size={18} className="text-violet-500 mt-0.5 shrink-0" /> {f}</li>
                ))}
              </ul>
            </Reveal>
            <Reveal variant="right" delay={120} className="card p-6 bg-gradient-to-br from-violet-50/50 to-white">
              <div className="flex items-center justify-between mb-5">
                <p className="font-semibold text-ink-900 text-sm">Sales Pipeline</p>
                <span className="badge bg-violet-50 text-violet-600">8 stages</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { stage: "New", count: 28, tone: "bg-ink-100 text-ink-600" },
                  { stage: "Qualified", count: 19, tone: "bg-brand-50 text-brand-600" },
                  { stage: "Proposal", count: 11, tone: "bg-violet-50 text-violet-600" },
                  { stage: "Won", count: 7, tone: "bg-emerald-50 text-emerald-600" },
                ].map((c) => (
                  <div key={c.stage} className="rounded-xl bg-white border border-[var(--border)] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-ink-500">{c.stage}</span>
                      <span className={`badge ${c.tone}`}>{c.count}</span>
                    </div>
                    <div className="mt-3 space-y-1.5">
                      {[...Array(2)].map((_, k) => (
                        <div key={k} className="h-2 rounded-full bg-ink-100" style={{ width: `${90 - k * 25}%` }} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-xl bg-gradient-to-r from-violet-500/10 to-brand-500/10 border border-[var(--border)] px-4 py-3 flex items-center justify-between">
                <span className="text-sm text-ink-600">Conversion rate</span>
                <span className="text-lg font-bold text-violet-600">24.6%</span>
              </div>
            </Reveal>
          </div>
      </section>

      {/* ============================= Digital ID Cards ============================= */}
      <section className="bg-ink-50/60 border-y border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
          <Reveal>
            <IdCardShowcase />
          </Reveal>
        </div>
      </section>

      {/* ============================= Why choose us ============================= */}
      <section className="bg-ink-50/60 border-y border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
          <Reveal>
            <div className="text-center max-w-2xl mx-auto mb-14">
              <p className="text-brand-600 font-semibold">Why WorkForcePro</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-ink-900 mt-2">Built for teams that mean business</h2>
              <p className="text-ink-500 mt-4">Premium engineering and thoughtful design, so your people actually enjoy using it.</p>
            </div>
          </Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {BENEFITS.map((b, i) => (
              <Reveal key={b.title} delay={(i % 3) * 80}>
                <div className="card p-6 h-full hover:-translate-y-1 transition-transform duration-300">
                  <div className="size-12 rounded-2xl bg-gradient-to-br from-brand-500/10 to-emerald-500/5 text-brand-600 grid place-items-center mb-4">
                    <b.icon size={24} />
                  </div>
                  <h3 className="font-semibold text-ink-900">{b.title}</h3>
                  <p className="text-sm text-ink-500 mt-1.5 leading-relaxed">{b.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============================= Stats counters ============================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <Reveal>
          <div className="gradient-mesh rounded-3xl px-8 py-14 text-white relative overflow-hidden">
            <div className="pointer-events-none absolute -top-16 right-10 size-72 rounded-full bg-brand-500/30 blur-3xl animate-glow" />
            <div className="relative grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {[
                { to: 12, suffix: "+", label: "Integrated modules" },
                { to: 8, suffix: "-stage", label: "CRM pipeline" },
                { to: 100, suffix: "%", label: "API-first platform" },
                { to: 50, suffix: "+", label: "Branches supported" },
              ].map((s) => (
                <div key={s.label}>
                  <p className="text-4xl sm:text-5xl font-bold">
                    <Counter to={s.to} suffix={s.suffix} />
                  </p>
                  <p className="text-sm text-white/60 mt-2">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* ============================= Testimonials ============================= */}
      <section className="bg-ink-50/60 border-y border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
          <Reveal>
            <div className="text-center max-w-2xl mx-auto mb-14">
              <p className="text-brand-600 font-semibold">Loved by teams</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-ink-900 mt-2">Don&apos;t just take our word for it</h2>
              <p className="text-ink-500 mt-4">Companies of every size run their people operations on WorkForcePro.</p>
            </div>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, i) => (
              <Reveal key={t.name} delay={i * 100}>
                <div className="card p-7 h-full flex flex-col hover:-translate-y-1 transition-transform duration-300">
                  <Quote size={28} className="text-brand-200" />
                  <div className="flex gap-0.5 mt-3">
                    {[...Array(5)].map((_, k) => <Star key={k} size={16} className="fill-amber-400 text-amber-400" />)}
                  </div>
                  <p className="text-ink-700 mt-4 leading-relaxed flex-1">&ldquo;{t.quote}&rdquo;</p>
                  <div className="flex items-center gap-3 mt-6 pt-6 border-t border-[var(--border)]">
                    <span className="size-11 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white grid place-items-center font-bold text-sm">{t.initials}</span>
                    <div>
                      <p className="font-semibold text-ink-900 text-sm">{t.name}</p>
                      <p className="text-xs text-ink-400">{t.role}</p>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============================= Pricing ============================= */}
      <section id="pricing" className="bg-white border-b border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
          <Reveal>
            <div className="text-center max-w-2xl mx-auto mb-14">
              <p className="text-brand-600 font-semibold">Pricing</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-ink-900 mt-2">Simple, transparent plans</h2>
              <p className="text-ink-500 mt-4">Start free for 14 days. Upgrade as your team grows.</p>
            </div>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {PLANS.map((p, i) => (
              <Reveal key={p.name} delay={i * 100}>
                <div className={`card p-7 flex flex-col h-full ${p.featured ? "ring-2 ring-brand-400 relative" : ""}`}>
                  {p.featured && <div className="absolute -top-3 left-1/2 -translate-x-1/2 badge bg-brand-600 text-white px-3"><Sparkles size={12} /> Most Popular</div>}
                  <h3 className="font-bold text-xl text-ink-900">{p.name}</h3>
                  <p className="text-sm text-ink-500 mt-1 min-h-[40px]">{p.desc}</p>
                  <div className="mt-4"><span className="text-4xl font-bold text-ink-900">{p.price}</span><span className="text-ink-500">{p.period}</span></div>
                  <ul className="mt-6 space-y-2.5 text-sm text-ink-600 flex-1">
                    {p.features.map((f) => <li key={f} className="flex items-center gap-2"><Check size={16} className="text-emerald-500" /> {f}</li>)}
                  </ul>
                  <Link href="/register" className={`${p.featured ? "btn-primary" : "btn-outline"} w-full mt-7`}>Get Started</Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============================= FAQ ============================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-brand-600 font-semibold">FAQ</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-ink-900 mt-2">Questions, answered</h2>
            <p className="text-ink-500 mt-4">Everything you need to know before getting started.</p>
          </div>
        </Reveal>
        <Reveal delay={80}>
          <Faq />
        </Reveal>
        <Reveal delay={120}>
          <p className="text-center text-sm text-ink-500 mt-10">
            Still have questions?{" "}
            <Link href="/contact" className="text-brand-600 font-semibold hover:underline">Talk to our team</Link>
          </p>
        </Reveal>
      </section>

      {/* ============================= Final CTA ============================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        <Reveal>
          <div className="gradient-mesh rounded-3xl px-8 py-16 text-center text-white relative overflow-hidden">
            <div className="pointer-events-none absolute -top-20 -left-10 size-80 rounded-full bg-brand-500/30 blur-3xl animate-glow" />
            <div className="pointer-events-none absolute -bottom-24 right-0 size-80 rounded-full bg-emerald-500/20 blur-3xl animate-float-slow" />
            <div className="relative">
              <div className="inline-flex items-center gap-2 glass rounded-full px-3 py-1 text-xs font-medium mb-6">
                <Sparkles size={14} /> 14-day free trial · No card required
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold">Ready to modernise your workplace?</h2>
              <p className="text-white/70 mt-4 max-w-xl mx-auto">Join companies running attendance, payroll and projects on WorkForcePro — beautifully, in one platform.</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/register" className="btn-primary text-base px-6 py-3">Start free trial <ArrowRight size={18} /></Link>
                <Link href="/contact" className="btn px-6 py-3 glass text-white hover:bg-white/15">Talk to us</Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
