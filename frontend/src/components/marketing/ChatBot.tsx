"use client";

import { useEffect, useRef, useState } from "react";
import { api, apiError } from "@/lib/api";
import { useSite } from "@/lib/site";
import { MessageSquare, X, Send, Bot, CheckCircle2 } from "lucide-react";

/* ====================================================================== */
/* Knowledge base — the bot answers anything about WorkForcePro.          */
/* ====================================================================== */

interface Kb { keywords: string[]; answer: string }

const KB: Kb[] = [
  { keywords: ["what is", "about", "workforcepro", "tell me", "overview", "platform"],
    answer: "WorkForcePro is an all-in-one, multi-company HRMS + Office CRM. It covers attendance, leave, payroll & compliance, projects, daily updates, productivity, announcements, ID cards and a sales CRM — all from one premium dashboard, with mobile-ready APIs." },
  { keywords: ["feature", "module", "what can", "offer", "do you have", "capabilities"],
    answer: "Core modules: ✅ GPS Attendance ✅ Leave ✅ Payroll (PF/ESIC/PT) ✅ Projects & Tasks ✅ Daily Updates ✅ Productivity ✅ CRM / Leads ✅ Digital ID Cards ✅ Advanced Reports (Excel/CSV/PDF) ✅ Announcements ✅ Employee Self-Service. Ask me about any one!" },
  { keywords: ["attendance", "gps", "check in", "checkin", "geofenc", "location", "wfh", "field"],
    answer: "Attendance is GPS-geofenced: employees check in as Office, Work-From-Home or Field Visit. Office check-in only works inside the branch radius — so presence is verified by location. Late/early and monthly reports are automatic." },
  { keywords: ["leave", "holiday", "time off", "vacation"],
    answer: "Leave management includes leave types, balances, apply/approve/reject/cancel, a shared calendar and reports — all with manager approvals." },
  { keywords: ["payroll", "salary", "pf", "esic", "pt", "professional tax", "compliance", "payslip"],
    answer: "Payroll auto-computes salaries with PF, ESIC and Professional Tax (all rates configurable — nothing hardcoded), attendance-based LOP, then generates approved, locked payslips as PDF." },
  { keywords: ["project", "task", "kanban"],
    answer: "Plan projects, assign tasks with priorities and due dates, track progress and hours, and comment — with reassignment and timelines." },
  { keywords: ["daily", "update", "report", "work report", "eod"],
    answer: "Employees submit structured daily work updates that flow Employee → Coordinator → Manager for review and approval." },
  { keywords: ["crm", "lead", "enquir", "sales", "pipeline"],
    answer: "The Office CRM captures enquiries and works them through an 8-stage pipeline (New → Contacted → Follow-Up → Qualified → Proposal → Negotiation → Won/Lost) with call logging and follow-ups. Each company's leads are fully isolated." },
  { keywords: ["id card", "id-card", "card", "qr"],
    answer: "Generate digital + printable employee ID cards with a QR code of verified details, an editable template (colors, fields, logo) and portrait or landscape layouts — download as PDF or print." },
  { keywords: ["report", "export", "excel", "csv", "pdf", "analytics"],
    answer: "Advanced reports for employees, attendance, leave, payroll, PF, ESIC and PT — with filters, totals and one-click export to Excel, CSV or PDF." },
  { keywords: ["role", "permission", "who can", "access", "hr", "accounts", "marketing", "developer", "coordinator"],
    answer: "Role-based access for Super Admin, Company Admin, HR, Accounts, Marketing, Developer, Project Coordinator, Manager and Employee — each sees only the modules they need." },
  { keywords: ["multi", "tenant", "company", "companies", "isolat", "branch"],
    answer: "WorkForcePro is multi-tenant: every company's data is fully isolated, with support for multiple branches, departments and designations." },
  { keywords: ["secur", "safe", "data", "privacy", "encrypt"],
    answer: "Security is built-in: company-level data isolation, role-based access control, secure token auth and OTP login. Sensitive integration secrets are encrypted." },
  { keywords: ["mobile", "app", "flutter", "android", "ios"],
    answer: "Every feature is exposed via clean REST APIs, so the upcoming Flutter mobile app (and any integration) works out of the box — attendance, payslips and updates in your pocket." },
  { keywords: ["price", "pricing", "cost", "plan", "how much", "charges", "fees"],
    answer: "Three plans: Starter ₹999/mo (up to 25 staff), Growth ₹2,999/mo (payroll, compliance, projects, reports — up to 100), and Enterprise ₹7,999/mo (everything, up to 1000). All start with a free trial." },
  { keywords: ["trial", "free", "demo account", "try"],
    answer: "Yes — there's a 14-day free trial (30 days on Enterprise), no card required. Just register your company to start." },
  { keywords: ["pay", "payment", "razorpay", "billing", "subscribe"],
    answer: "Subscriptions are billed securely via Razorpay (cards, UPI, netbanking). Upgrade or change plans anytime from Billing." },
  { keywords: ["start", "register", "sign up", "signup", "create account", "onboard", "get started"],
    answer: "Getting started takes minutes: click ‘Get Started’, register your company, add your team, switch on the modules you need — and you're live. Want me to have someone walk you through it?" },
  { keywords: ["integrat", "smtp", "email", "firebase", "api", "notification"],
    answer: "Each company can add its own SMTP (to receive leads by email) and Firebase (for push notifications). Both are optional — if not configured, nothing breaks. Plus a full REST API." },
  { keywords: ["support", "help", "contact", "reach", "email you", "phone"],
    answer: "We're at sandipspeakstoyou@gmail.com and +91 91238 62657 (Mon–Sat, 9:30am–6:30pm IST). Want me to take your details so our team can reach out?" },
];

const INTENT_CONTACT = ["demo", "contact", "talk", "call me", "callback", "sales", "reach out", "interested", "buy", "purchase", "get a quote", "book"];

function answerFor(input: string): string {
  const q = input.toLowerCase();
  let best: Kb | null = null;
  let bestScore = 0;
  for (const item of KB) {
    const score = item.keywords.reduce((s, k) => (q.includes(k) ? s + 1 : s), 0);
    if (score > bestScore) { bestScore = score; best = item; }
  }
  if (best && bestScore > 0) return best.answer;
  return "I can tell you about features, pricing, attendance, payroll, CRM, ID cards, security, the mobile app and more. Ask away — or tap ‘Book a demo’ and I'll take your details.";
}

/* ====================================================================== */
/* Strict validators — spam guard for the lead-capture flow.              */
/* ====================================================================== */

function validateName(raw: string): string | null {
  const v = raw.trim().replace(/\s+/g, " ");
  if (v.length < 2 || v.length > 50) return "Please enter your full name (2–50 letters).";
  if (/\d/.test(v)) return "Names can't contain numbers. Please enter your real name.";
  if (!/^[A-Za-z][A-Za-z .'-]*$/.test(v)) return "Please use letters only — no symbols.";
  for (const word of v.split(" ")) {
    const w = word.replace(/[.'-]/g, "");
    if (!w) continue;
    if (w.length > 3 && !/[aeiou]/i.test(w)) return "That doesn't look like a real name. Please try again.";
    if (/[bcdfghjklmnpqrstvwxyz]{5,}/i.test(w)) return "That doesn't look like a real name. Please try again.";
    if (/(.)\1\1/i.test(w)) return "That doesn't look like a real name. Please try again.";
  }
  return null;
}
function validateMobile(raw: string): string | null {
  if (!/^[6-9]\d{9}$/.test(raw.replace(/\D/g, ""))) return "Please enter a valid 10-digit mobile number.";
  return null;
}
function validateEmail(raw: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw.trim())) return "Please enter a valid email (e.g. name@company.com).";
  return null;
}
function validateMessage(raw: string): string | null {
  if (raw.trim().length < 5) return "Tell us a little more so we can help (a few words).";
  return null;
}

interface Step { key: "name" | "mobile" | "email" | "company_name" | "message"; question: string; validate: (v: string) => string | null; optional?: boolean }
const STEPS: Step[] = [
  { key: "name", question: "Sure! May I know your name?", validate: validateName },
  { key: "mobile", question: "Thanks! Your 10-digit mobile number?", validate: validateMobile },
  { key: "email", question: "And your email address?", validate: validateEmail },
  { key: "company_name", question: "Which company are you with? (type 'skip' if personal)", validate: () => null, optional: true },
  { key: "message", question: "Lastly — what would you like help with?", validate: validateMessage },
];

interface Msg { from: "bot" | "user"; text: string }
const CHIPS = ["Features", "Pricing", "ID Cards", "Mobile app", "Book a demo"];

export function ChatBot() {
  const site = useSite();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [mode, setMode] = useState<"qa" | "capture" | "done">("qa");
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [input, setInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([{ from: "bot", text: "Hi! 👋 I'm WorkForcePro's assistant. Ask me anything about the platform, or tap a topic below." }]);
    }
  }, [open, messages.length]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, submitting]);

  const botSay = (text: string) => setMessages((m) => [...m, { from: "bot", text }]);

  const startCapture = () => {
    setMode("capture");
    setStepIndex(0);
    setAnswers({});
    setTimeout(() => botSay(STEPS[0].question), 250);
  };

  const submitEnquiry = async (finalAnswers: Record<string, string>) => {
    setSubmitting(true);
    try {
      await api.post("/enquiries", {
        name: finalAnswers.name,
        phone: finalAnswers.mobile,
        email: finalAnswers.email,
        company_name: finalAnswers.company_name && finalAnswers.company_name.toLowerCase() !== "skip" ? finalAnswers.company_name : null,
        subject: "Chatbot Enquiry",
        message: finalAnswers.message,
      });
      botSay("Perfect — I've shared your details with our team. We'll reach out very soon. 🎉");
      botSay("Anything else you'd like to know about WorkForcePro?");
      setMode("qa");
    } catch (err) {
      botSay("Hmm, I couldn't send that. Please try again or email sandipspeakstoyou@gmail.com.");
      botSay(apiError(err));
      setMode("qa");
    } finally {
      setSubmitting(false);
    }
  };

  const process = (value: string) => {
    if (mode === "capture") {
      const step = STEPS[stepIndex];
      const error = step.optional ? null : step.validate(value);
      if (error) { setTimeout(() => { botSay(error); botSay(step.question); }, 250); return; }
      const updated = { ...answers, [step.key]: value };
      setAnswers(updated);
      const next = stepIndex + 1;
      if (next < STEPS.length) { setStepIndex(next); setTimeout(() => botSay(STEPS[next].question), 300); }
      else { setTimeout(() => submitEnquiry(updated), 300); }
      return;
    }
    // QA mode: detect a contact intent, else answer from the KB.
    const lc = value.toLowerCase();
    if (INTENT_CONTACT.some((k) => lc.includes(k))) { startCapture(); return; }
    setTimeout(() => botSay(answerFor(value)), 300);
  };

  const send = (text: string) => {
    const value = text.trim();
    if (!value || submitting) return;
    setMessages((m) => [...m, { from: "user", text: value }]);
    setInput("");
    process(value);
  };

  const onChip = (chip: string) => {
    if (chip === "Book a demo") { setMessages((m) => [...m, { from: "user", text: chip }]); startCapture(); return; }
    send(chip);
  };

  if (site.enable_chatbot === false) return null;

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 right-5 z-[80] size-14 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-[0_10px_30px_rgba(79,70,229,.45)] grid place-items-center hover:-translate-y-0.5 transition"
        aria-label="Chat with us"
      >
        {open ? <X size={24} /> : <MessageSquare size={24} />}
      </button>

      {open && (
        <div className="fixed bottom-24 right-5 z-[80] w-[370px] max-w-[calc(100vw-2.5rem)] h-[540px] max-h-[calc(100vh-8rem)] flex flex-col rounded-2xl overflow-hidden bg-white shadow-2xl border border-[var(--border)] animate-rise">
          <div className="gradient-mesh text-white px-4 py-3.5 flex items-center gap-3">
            <div className="size-9 rounded-xl glass grid place-items-center"><Bot size={18} /></div>
            <div>
              <p className="font-semibold leading-none">WorkForcePro Assistant</p>
              <p className="text-[11px] text-white/60 mt-1">Ask anything · replies instantly</p>
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3.5 py-4 space-y-2.5 bg-ink-50/40">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm whitespace-pre-line ${m.from === "user" ? "bg-brand-600 text-white rounded-br-sm" : "bg-white border border-[var(--border)] text-ink-700 rounded-bl-sm"}`}>
                  {m.text}
                </div>
              </div>
            ))}
            {submitting && <div className="flex justify-start"><div className="bg-white border border-[var(--border)] rounded-2xl px-3.5 py-2.5 text-sm text-ink-400">typing…</div></div>}

            {mode === "qa" && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {CHIPS.map((c) => (
                  <button key={c} onClick={() => onChip(c)} className="text-xs font-medium px-2.5 py-1.5 rounded-full bg-white border border-brand-200 text-brand-700 hover:bg-brand-50">
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-3 border-t border-[var(--border)] flex items-center gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send(input)}
              placeholder={mode === "capture" ? "Type your answer…" : "Ask about features, pricing…"}
              className="input flex-1"
              disabled={submitting}
            />
            <button onClick={() => send(input)} disabled={submitting || !input.trim()} className="btn-primary !px-3 shrink-0"><Send size={16} /></button>
          </div>
        </div>
      )}
    </>
  );
}
