"use client";

import { useState } from "react";
import { api, apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, PageLoader } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Check, Sparkles, Zap } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

declare global { interface Window { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void } } }

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

const FEATURES: [string, string][] = [
  ["payroll_enabled", "Payroll"], ["attendance_enabled", "Attendance"], ["leave_enabled", "Leave"],
  ["pf_enabled", "PF"], ["esic_enabled", "ESIC"], ["pt_enabled", "Professional Tax"],
  ["project_management_enabled", "Projects & Tasks"], ["daily_updates_enabled", "Daily Updates"], ["productivity_tracking_enabled", "Productivity"],
];

export default function BillingPage() {
  const { user, refresh } = useAuth();
  const { success, error } = useToast();
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [busy, setBusy] = useState<number | null>(null);

  const plansQ = useFetch(async () => (await api.get("/plans")).data.data as Record<string, unknown>[], []);
  const statusQ = useFetch(async () => (await api.get("/subscription/status")).data.data, []);

  const subscribe = async (plan: Record<string, unknown>) => {
    setBusy(plan.id as number);
    try {
      const ok = await loadRazorpay();
      if (!ok) { error("Could not load payment gateway."); return; }

      const { data } = await api.post("/billing/payments/order", { plan_id: plan.id, billing_cycle: cycle });
      const order = data.data;

      const rzp = new window.Razorpay!({
        key: order.razorpay_key,
        amount: order.amount,
        currency: order.currency,
        name: "WorkForcePro",
        description: `${order.plan} — ${cycle}`,
        order_id: order.order_id,
        prefill: order.prefill,
        theme: { color: "#4f46e5" },
        handler: async (resp: Record<string, string>) => {
          try {
            await api.post("/billing/payments/verify", {
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            });
            success("Payment successful! Subscription activated.");
            await refresh();
            statusQ.reload();
          } catch (e) { error(apiError(e)); }
        },
      });
      rzp.open();
    } catch (e) { error(apiError(e)); } finally { setBusy(null); }
  };

  if (plansQ.loading) return <PageLoader />;
  const plans = plansQ.data ?? [];
  const status = statusQ.data;

  return (
    <div>
      <PageHeader title="Billing & Plans" subtitle="Choose the plan that fits your team." />

      {status && (
        <Card className="p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-ink-500">Current subscription</p>
            <div className="flex items-center gap-3 mt-1">
              <p className="text-lg font-bold text-ink-900">{status.plan ?? "No active plan"}</p>
              <StatusBadge value={status.status} />
            </div>
            {status.ends_at && <p className="text-sm text-ink-500 mt-1">{status.days_left} days left · renews {new Date(status.ends_at).toLocaleDateString("en-IN")}</p>}
          </div>
          <div className="inline-flex rounded-xl bg-ink-100 p-1">
            <button onClick={() => setCycle("monthly")} className={`px-4 py-1.5 rounded-lg text-sm font-medium ${cycle === "monthly" ? "bg-white shadow text-ink-900" : "text-ink-500"}`}>Monthly</button>
            <button onClick={() => setCycle("yearly")} className={`px-4 py-1.5 rounded-lg text-sm font-medium ${cycle === "yearly" ? "bg-white shadow text-ink-900" : "text-ink-500"}`}>Yearly <span className="text-emerald-600">·save</span></button>
          </div>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan, idx) => {
          const price = cycle === "yearly" ? plan.yearly_price : plan.monthly_price;
          const current = status?.plan === plan.name;
          const featured = idx === 1;
          return (
            <Card key={plan.id as number} className={`p-6 flex flex-col ${featured ? "ring-2 ring-brand-400 relative" : ""}`}>
              {featured && <div className="absolute -top-3 left-1/2 -translate-x-1/2 badge bg-brand-600 text-white px-3"><Sparkles size={12} /> Popular</div>}
              <div className="flex items-center gap-2">
                <div className={`size-10 rounded-xl grid place-items-center ${featured ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-600"}`}><Zap size={20} /></div>
                <h3 className="font-bold text-lg text-ink-900">{plan.name as string}</h3>
              </div>
              <p className="text-sm text-ink-500 mt-2 min-h-[40px]">{plan.description as string}</p>
              <div className="mt-4">
                <span className="text-3xl font-bold text-ink-900">{formatCurrency(price as number)}</span>
                <span className="text-ink-500">/{cycle === "yearly" ? "yr" : "mo"}</span>
              </div>
              <div className="mt-4 text-sm text-ink-600 space-y-1.5 flex-1">
                <p>Up to <b>{plan.employee_limit as number}</b> employees · <b>{plan.branch_limit as number}</b> branches</p>
                {FEATURES.filter(([k]) => plan[k]).map(([k, label]) => (
                  <p key={k} className="flex items-center gap-2"><Check size={15} className="text-emerald-500" /> {label}</p>
                ))}
              </div>
              <Button className="w-full mt-6" variant={current ? "outline" : "primary"} disabled={current} loading={busy === plan.id} onClick={() => subscribe(plan)}>
                {current ? "Current Plan" : "Choose Plan"}
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
