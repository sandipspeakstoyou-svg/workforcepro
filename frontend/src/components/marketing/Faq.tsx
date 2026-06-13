"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

type QA = { q: string; a: string };

const FAQS: QA[] = [
  {
    q: "How is our company data kept secure and isolated?",
    a: "Every company runs in its own isolated tenant with role-based access control and secure authentication. Your data is never shared across companies, and granular permissions ensure people only see what their role allows.",
  },
  {
    q: "Can I manage multiple companies or branches from one account?",
    a: "Yes. WorkForcePro is multi-tenant and multi-branch by design. You can run several companies and up to 50 branches (Enterprise) from a single, unified admin experience with per-branch reporting.",
  },
  {
    q: "Is there a mobile app for employees?",
    a: "Our APIs are Flutter-ready and power a mobile experience for GPS check-in/out, leave requests, payslips and daily updates — so field and remote staff can do everything from their phone.",
  },
  {
    q: "Do you offer a free trial?",
    a: "Absolutely. Every plan starts with a 14-day free trial and no credit card is required. Enterprise customers get an extended 30-day trial to roll out across larger teams.",
  },
  {
    q: "How do payments and billing work?",
    a: "Billing is handled securely through Razorpay, supporting cards, UPI, net-banking and wallets. You can upgrade, downgrade or cancel at any time, and invoices are generated automatically.",
  },
  {
    q: "What kind of support do you provide?",
    a: "All plans include email support, Growth adds priority support, and Enterprise comes with a dedicated support contact to help with onboarding, configuration and ongoing rollout.",
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="max-w-3xl mx-auto divide-y divide-[var(--border)]">
      {FAQS.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q} className="py-1">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : i)}
              aria-expanded={isOpen}
              className="w-full flex items-center justify-between gap-4 text-left py-5 group"
            >
              <span className="font-semibold text-ink-900 group-hover:text-brand-600 transition-colors">
                {item.q}
              </span>
              <ChevronDown
                size={20}
                className={`shrink-0 text-ink-400 transition-transform duration-300 ${isOpen ? "rotate-180 text-brand-600" : ""}`}
              />
            </button>
            <div
              className={`grid transition-all duration-300 ease-out ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
            >
              <div className="overflow-hidden">
                <p className="text-ink-500 leading-relaxed pb-5 pr-8">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default Faq;
