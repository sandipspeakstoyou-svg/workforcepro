"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { PageHeader, EmptyState, TableSkeleton } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Receipt, Wallet } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function AdminPaymentsPage() {
  const [page, setPage] = useState(1);

  const { data, loading } = useFetch(
    async () => (await api.get(`/admin/payments?page=${page}&per_page=15`)).data,
    [page]
  );
  const revenueQ = useFetch(async () => (await api.get("/admin/reports/revenue")).data.data as Record<string, unknown>, []);

  const payments: Record<string, unknown>[] = data?.data ?? [];
  const meta = data?.meta as Record<string, number> | undefined;
  const totalRevenue = (revenueQ.data?.total_revenue as number) ?? 0;

  return (
    <div>
      <PageHeader title="Payments" subtitle="Subscription payments across all tenants." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 mb-6">
        <StatCard label="Total Revenue" value={revenueQ.loading ? "—" : formatCurrency(totalRevenue)} icon={<Wallet size={22} />} tone="emerald" />
      </div>

      <Card>
        {loading ? (
          <TableSkeleton cols={6} />
        ) : payments.length === 0 ? (
          <EmptyState icon={<Receipt size={24} />} title="No payments yet" subtitle="Subscription payments will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-500 border-b border-[var(--border)]">
                  <th className="px-5 py-3 font-medium">Company</th>
                  <th className="px-5 py-3 font-medium">Plan</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium">Billing Cycle</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {payments.map((p) => {
                  const company = (p.company as Record<string, unknown>)?.name as string ?? (p.company_name as string) ?? "—";
                  const plan = (p.plan as Record<string, unknown>)?.name as string ?? (p.plan as string) ?? "—";
                  return (
                    <tr key={p.id as number} className="hover:bg-ink-50/60">
                      <td className="px-5 py-3 font-medium text-ink-900">{company}</td>
                      <td className="px-5 py-3 text-ink-600">{plan}</td>
                      <td className="px-5 py-3 font-medium text-ink-800">{formatCurrency(p.amount as number)}</td>
                      <td className="px-5 py-3 text-ink-600">{(p.billing_cycle as string) ?? "—"}</td>
                      <td className="px-5 py-3"><StatusBadge value={p.status as string} /></td>
                      <td className="px-5 py-3 text-ink-600">{formatDate((p.paid_at as string) ?? (p.created_at as string))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {meta && meta.last_page > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-[var(--border)] text-sm">
            <span className="text-ink-500">Showing {meta.from}–{meta.to} of {meta.total}</span>
            <div className="flex gap-2">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button variant="outline" disabled={page >= meta.last_page} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
