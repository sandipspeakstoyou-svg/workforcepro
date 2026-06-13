import Link from "next/link";
import { Target, Eye, Heart, ShieldCheck, Zap, Users, ArrowRight } from "lucide-react";
import { Reveal } from "@/components/marketing/Reveal";

export const metadata = { title: "About Us — WorkForcePro" };

const VALUES = [
  { icon: ShieldCheck, title: "Trust & Security", desc: "Company-isolated data, role-based access and secure authentication by design." },
  { icon: Zap, title: "Simplicity", desc: "Powerful HR workflows that feel effortless for admins and employees alike." },
  { icon: Heart, title: "People First", desc: "Tools that respect employees' time — from one-tap check-in to instant payslips." },
];

export default function AboutPage() {
  return (
    <div>
      <section className="gradient-mesh text-white relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 left-1/3 size-96 rounded-full bg-brand-500/25 blur-3xl animate-glow" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-20 text-center relative animate-rise">
          <h1 className="text-4xl sm:text-5xl font-bold">About WorkForcePro</h1>
          <p className="mt-5 text-lg text-white/70 max-w-2xl mx-auto">
            We&apos;re on a mission to give every company — from a 10-person startup to a 1000-person enterprise — a single, elegant platform to manage their people.
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16 grid md:grid-cols-2 gap-6">
        <Reveal>
          <div className="card p-8 h-full hover:-translate-y-1 transition-transform duration-300">
            <div className="size-12 rounded-2xl bg-brand-50 text-brand-600 grid place-items-center mb-4"><Target size={24} /></div>
            <h2 className="text-xl font-bold text-ink-900">Our Mission</h2>
            <p className="text-ink-600 mt-2 leading-relaxed">
              To replace the tangle of spreadsheets and disconnected tools with one unified HRMS — covering attendance, leave, payroll, compliance, projects and productivity — that teams actually enjoy using.
            </p>
          </div>
        </Reveal>
        <Reveal delay={120}>
          <div className="card p-8 h-full hover:-translate-y-1 transition-transform duration-300">
            <div className="size-12 rounded-2xl bg-violet-50 text-violet-600 grid place-items-center mb-4"><Eye size={24} /></div>
            <h2 className="text-xl font-bold text-ink-900">Our Vision</h2>
            <p className="text-ink-600 mt-2 leading-relaxed">
              A world where managing a workforce is transparent, fair and instant — accessible from any device, in any location, powered by automation and ready for AI.
            </p>
          </div>
        </Reveal>
      </section>

      <section className="bg-ink-50/60 border-y border-[var(--border)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
          <Reveal>
            <h2 className="text-3xl font-bold text-ink-900 text-center mb-12">What we stand for</h2>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-6">
            {VALUES.map((v, i) => (
              <Reveal key={v.title} delay={i * 100}>
                <div className="card p-6 text-center h-full hover:-translate-y-1 transition-transform duration-300">
                  <div className="size-12 rounded-2xl bg-gradient-to-br from-brand-500/10 to-brand-600/5 text-brand-600 grid place-items-center mx-auto mb-4"><v.icon size={24} /></div>
                  <h3 className="font-semibold text-ink-900">{v.title}</h3>
                  <p className="text-sm text-ink-500 mt-2 leading-relaxed">{v.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid sm:grid-cols-3 gap-6 text-center">
          {[["12+", "Modules"], ["Multi-tenant", "Architecture"], ["Flutter-ready", "Mobile APIs"]].map(([a, b], i) => (
            <Reveal key={b} delay={i * 100}>
              <div className="card p-8 h-full hover:-translate-y-1 transition-transform duration-300">
                <p className="text-3xl font-bold text-brand-600">{a}</p>
                <p className="text-ink-500 mt-1">{b}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal delay={120}>
          <div className="text-center mt-12">
            <Link href="/register" className="btn-primary text-base px-6 py-3">Start your free trial <ArrowRight size={18} /></Link>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
