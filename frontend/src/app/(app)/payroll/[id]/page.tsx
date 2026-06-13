"use client";

import { useParams, useRouter } from "next/navigation";
import { api, apiError, downloadFile } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageLoader, EmptyState } from "@/components/ui/Misc";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { ArrowLeft, Wallet, TrendingDown, BadgeIndianRupee, Download } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

type Rec = Record<string, unknown>;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function PayrollDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { error } = useToast();

  const runQ = useFetch(async () => (await api.get(`/payroll/${id}`)).data.data as Rec, [id]);

  if (runQ.loading) return <PageLoader />;
  const run = runQ.data;
  if (!run) return <EmptyState icon={<Wallet size={24} />} title="Payroll run not found" subtitle="This payroll run may have been removed." />;

  const items = (run.items as Rec[]) ?? [];
  const month = Number(run.month);
  const period = `${MONTHS[month - 1] ?? ""} ${run.year as number}`;

  const downloadPayslip = async (itemId: number) => {
    try {
      await downloadFile(`/payroll-items/${itemId}/payslip`, `payslip-${itemId}.pdf`);
    } catch (err) {
      error(apiError(err) || "Could not download payslip.");
    }
  };

  return (
    <div>
      <button onClick={() => router.push("/payroll")} className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-800 mb-4">
        <ArrowLeft size={16} /> Back to Payroll
      </button>

      {/* Header */}
      <Card className="p-6 mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-ink-900">{(run.title as string) || period}</h1>
          <StatusBadge value={run.status as string} />
        </div>
        <p className="text-ink-500 mt-1">
          {period}
          {run.employee_count != null ? ` · ${run.employee_count as number} employees` : ""}
        </p>
      </Card>

      {/* Stats */}
      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <StatCard label="Total Gross" value={formatCurrency(run.total_gross as number)} icon={<Wallet size={22} />} tone="brand" />
        <StatCard label="Total Deductions" value={formatCurrency(run.total_deductions as number)} icon={<TrendingDown size={22} />} tone="rose" />
        <StatCard label="Net Pay" value={formatCurrency(run.total_net as number)} icon={<BadgeIndianRupee size={22} />} tone="emerald" />
      </div>

      {/* Items */}
      <Card>
        <CardHeader title="Payroll Items" subtitle={`${items.length} employee${items.length === 1 ? "" : "s"}`} />
        {items.length === 0 ? (
          <EmptyState icon={<Wallet size={24} />} title="No items" subtitle="This payroll run has no employee items." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-500 border-b border-[var(--border)]">
                  <th className="px-5 py-3 font-medium">Employee</th>
                  <th className="px-5 py-3 font-medium">Gross</th>
                  <th className="px-5 py-3 font-medium">PF</th>
                  <th className="px-5 py-3 font-medium">ESIC</th>
                  <th className="px-5 py-3 font-medium">PT</th>
                  <th className="px-5 py-3 font-medium">Deductions</th>
                  <th className="px-5 py-3 font-medium">Net</th>
                  <th className="px-5 py-3 font-medium">Paid / LOP</th>
                  <th className="px-5 py-3 font-medium text-right">Payslip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {items.map((it) => {
                  const emp = (it.employee as Rec) ?? null;
                  return (
                    <tr key={it.id as number} className="hover:bg-ink-50/60">
                      <td className="px-5 py-3">
                        <p className="font-medium text-ink-900">{(emp?.full_name as string) ?? "—"}</p>
                        {emp?.employee_code ? <p className="text-xs text-ink-400 font-mono">{emp.employee_code as string}</p> : null}
                      </td>
                      <td className="px-5 py-3 text-ink-600">{formatCurrency(it.gross as number)}</td>
                      <td className="px-5 py-3 text-ink-600">{formatCurrency(it.pf_employee as number)}</td>
                      <td className="px-5 py-3 text-ink-600">{formatCurrency(it.esic_employee as number)}</td>
                      <td className="px-5 py-3 text-ink-600">{formatCurrency(it.professional_tax as number)}</td>
                      <td className="px-5 py-3 text-ink-600">{formatCurrency(it.total_deductions as number)}</td>
                      <td className="px-5 py-3 font-semibold text-ink-900">{formatCurrency(it.net_pay as number)}</td>
                      <td className="px-5 py-3 text-ink-600">
                        {(it.paid_days as number) ?? "—"} / {(it.lop_days as number) ?? 0}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button variant="outline" onClick={() => downloadPayslip(it.id as number)}>
                          <Download size={14} /> Payslip
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
