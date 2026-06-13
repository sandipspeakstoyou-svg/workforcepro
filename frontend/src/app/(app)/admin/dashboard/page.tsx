"use client";

import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { PageHeader, EmptyState } from "@/components/ui/Misc";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/Badge";
import { Building2, CheckCircle2, CreditCard, Wallet } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";

  const { data, loading } = useFetch(
    async () => (isSuperAdmin ? (await api.get("/admin/dashboard")).data.data as Record<string, unknown> : null),
    [isSuperAdmin]
  );

  if (!isSuperAdmin) {
    return (
      <div>
        <PageHeader title="Platform" subtitle="Super admin area." />
        <Card><EmptyState icon={<Building2 size={24} />} title="Access restricted" subtitle="This area is only available to platform administrators." /></Card>
      </div>
    );
  }

  const revenue = (data?.revenue as Record<string, unknown>) ?? {};
  const byMonth: Record<string, unknown>[] = (revenue.by_month as Record<string, unknown>[]) ?? [];
  const planDist: Record<string, unknown>[] = (data?.plan_distribution as Record<string, unknown>[]) ?? [];
  const recent: Record<string, unknown>[] = (data?.recent_companies as Record<string, unknown>[]) ?? [];
  const maxMonth = Math.max(1, ...byMonth.map((m) => Number(m.total ?? 0)));

  return (
    <div>
      <PageHeader title="Platform Overview" subtitle="Tenants, subscriptions and revenue across the platform." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6">
        <StatCard label="Total Companies" value={loading ? "—" : (data?.total_companies as number) ?? 0} icon={<Building2 size={22} />} tone="brand" />
        <StatCard label="Active Companies" value={loading ? "—" : (data?.active_companies as number) ?? 0} icon={<CheckCircle2 size={22} />} tone="emerald" />
        <StatCard label="Active Subscriptions" value={loading ? "—" : (data?.active_subscriptions as number) ?? 0} icon={<CreditCard size={22} />} tone="violet" />
        <StatCard label="Total Revenue" value={loading ? "—" : formatCurrency((revenue.total as number) ?? (data?.total_revenue as number))} icon={<Wallet size={22} />} tone="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Revenue by month" />
          <div className="p-5 space-y-3">
            {byMonth.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-400">No revenue data yet.</p>
            ) : (
              byMonth.map((m, i) => {
                const total = Number(m.total ?? 0);
                return (
                  <div key={i} className="flex items-center gap-3">
                    <span className="w-20 shrink-0 text-sm text-ink-600">{m.month as string}</span>
                    <div className="flex-1 h-3 rounded-full bg-ink-100 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${(total / maxMonth) * 100}%` }} />
                    </div>
                    <span className="w-24 shrink-0 text-right text-sm font-medium text-ink-800">{formatCurrency(total)}</span>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Plan distribution" />
          <div className="divide-y divide-[var(--border)]">
            {planDist.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-ink-400">No plans yet.</p>
            ) : (
              planDist.map((p, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-3.5">
                  <span className="font-medium text-ink-800">{p.plan as string}</span>
                  <span className="badge bg-brand-50 text-brand-700">{(p.count as number) ?? 0}</span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Recent companies" />
        {recent.length === 0 ? (
          <EmptyState icon={<Building2 size={24} />} title="No companies yet" subtitle="New tenants will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-500 border-b border-[var(--border)]">
                  <th className="px-5 py-3 font-medium">Company</th>
                  <th className="px-5 py-3 font-medium">Code</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {recent.map((c) => (
                  <tr key={c.id as number} className="hover:bg-ink-50/60">
                    <td className="px-5 py-3 font-medium text-ink-900">{c.name as string}</td>
                    <td className="px-5 py-3 font-mono text-ink-600">{c.company_code as string}</td>
                    <td className="px-5 py-3"><StatusBadge value={c.status as string} /></td>
                    <td className="px-5 py-3 text-ink-600">{formatDate(c.created_at as string)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
