"use client";

import { useState } from "react";
import Link from "next/link";
import { api, apiError, downloadFile } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, EmptyState, TableSkeleton } from "@/components/ui/Misc";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Field, Select } from "@/components/ui/Field";
import { Pagination, PageMeta } from "@/components/ui/Pagination";
import { Wallet, Plus, Download, CheckCircle2, Lock, Eye } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function PayrollPage() {
  const { user, can } = useAuth();
  const isAdmin = can("payroll.view") && ["company_admin", "hr_manager"].includes(user?.role ?? "");
  return isAdmin ? <AdminPayroll /> : <MyPayslips />;
}

function AdminPayroll() {
  const { success, error } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const now = new Date();
  const [form, setForm] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const [status, setStatus] = useState("");
  const [year, setYear] = useState("");
  const [page, setPage] = useState(1);

  const { data, loading, reload } = useFetch(async () => {
    const params = new URLSearchParams({ page: String(page), per_page: "12" });
    if (status) params.set("filter[status]", status);
    if (year) params.set("filter[year]", year);
    return (await api.get(`/payroll?${params.toString()}`)).data;
  }, [status, year, page]);
  const runs = data?.data ?? [];
  const meta = data?.meta as PageMeta | undefined;

  const generate = async () => {
    setBusy(true);
    try {
      await api.post("/payroll/generate", form);
      success("Payroll generated.");
      setOpen(false);
      reload();
    } catch (e) { error(apiError(e)); } finally { setBusy(false); }
  };

  const act = async (id: number, action: "approve" | "lock") => {
    try {
      await api.post(`/payroll/${id}/${action}`);
      success(`Payroll ${action}d.`);
      reload();
    } catch (e) { error(apiError(e)); }
  };

  return (
    <div>
      <PageHeader title="Payroll" subtitle="Generate, approve and lock monthly payroll." action={<Button onClick={() => setOpen(true)}><Plus size={16} /> Generate Payroll</Button>} />

      <Card className="mb-6">
        <div className="p-4 flex flex-wrap items-center gap-3">
          <div className="w-44">
            <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              <option value="draft">Draft</option>
              <option value="generated">Generated</option>
              <option value="approved">Approved</option>
              <option value="locked">Locked</option>
              <option value="paid">Paid</option>
            </Select>
          </div>
          <div className="w-44">
            <Select value={year} onChange={(e) => { setYear(e.target.value); setPage(1); }}>
              <option value="">All years</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
            </Select>
          </div>
        </div>
      </Card>

      <Card>
        {loading ? <TableSkeleton cols={6} /> : runs.length === 0 ? (
          <EmptyState icon={<Wallet size={24} />} title="No payroll runs" subtitle="Generate your first monthly payroll." action={<Button onClick={() => setOpen(true)}><Plus size={16} /> Generate</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-ink-500 border-b border-[var(--border)]">
                <th className="px-5 py-3 font-medium">Period</th><th className="px-5 py-3 font-medium">Employees</th>
                <th className="px-5 py-3 font-medium">Gross</th><th className="px-5 py-3 font-medium">Net</th>
                <th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-[var(--border)]">
                {runs.map((p: Record<string, unknown>) => (
                  <tr key={p.id as number} className="hover:bg-ink-50/60">
                    <td className="px-5 py-3 font-medium text-ink-800">{MONTHS[(p.month as number) - 1]} {p.year as number}</td>
                    <td className="px-5 py-3 text-ink-600">{p.employee_count as number}</td>
                    <td className="px-5 py-3 text-ink-600">{formatCurrency(p.total_gross as number)}</td>
                    <td className="px-5 py-3 font-semibold text-ink-900">{formatCurrency(p.total_net as number)}</td>
                    <td className="px-5 py-3"><StatusBadge value={p.status as string} /></td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Link href={`/payroll/${p.id}`} className="btn-outline"><Eye size={14} /> View</Link>
                        {p.status === "generated" && <Button variant="outline" onClick={() => act(p.id as number, "approve")}><CheckCircle2 size={14} /> Approve</Button>}
                        {p.status === "approved" && <Button variant="outline" onClick={() => act(p.id as number, "lock")}><Lock size={14} /> Lock</Button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Pagination meta={meta} page={page} onChange={setPage} />

      <Modal open={open} onClose={() => setOpen(false)} title="Generate Payroll" size="sm">
        <div className="space-y-4">
          <Field label="Month"><Select value={form.month} onChange={(e) => setForm((f) => ({ ...f, month: Number(e.target.value) }))}>{MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}</Select></Field>
          <Field label="Year"><Select value={form.year} onChange={(e) => setForm((f) => ({ ...f, year: Number(e.target.value) }))}>{[now.getFullYear(), now.getFullYear() - 1].map((y) => <option key={y} value={y}>{y}</option>)}</Select></Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button loading={busy} onClick={generate}>Generate</Button></div>
        </div>
      </Modal>
    </div>
  );
}

function MyPayslips() {
  const { error } = useToast();
  const [page, setPage] = useState(1);
  const { data, loading } = useFetch(async () => {
    const params = new URLSearchParams({ page: String(page), per_page: "15" });
    return (await api.get(`/payroll/my-payslips?${params.toString()}`)).data;
  }, [page]);
  const items = data?.data ?? [];
  const meta = data?.meta as PageMeta | undefined;

  const download = async (id: number, label: string) => {
    try { await downloadFile(`/payroll-items/${id}/payslip`, `payslip-${label}.pdf`); }
    catch { error("Could not download payslip."); }
  };

  return (
    <div>
      <PageHeader title="My Payslips" subtitle="Download your monthly payslips." />
      <Card>
        {loading ? <TableSkeleton cols={4} /> : items.length === 0 ? (
          <EmptyState icon={<Wallet size={24} />} title="No payslips yet" subtitle="Your payslips will appear here once payroll is processed." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-ink-500 border-b border-[var(--border)]">
                <th className="px-5 py-3 font-medium">Period</th><th className="px-5 py-3 font-medium">Gross</th>
                <th className="px-5 py-3 font-medium">Deductions</th><th className="px-5 py-3 font-medium">Net Pay</th>
                <th className="px-5 py-3 font-medium text-right">Payslip</th>
              </tr></thead>
              <tbody className="divide-y divide-[var(--border)]">
                {items.map((i: Record<string, unknown>) => {
                  const pr = i.payroll as Record<string, unknown>;
                  const label = `${pr?.year}-${String(pr?.month).padStart(2, "0")}`;
                  return (
                    <tr key={i.id as number} className="hover:bg-ink-50/60">
                      <td className="px-5 py-3 font-medium text-ink-800">{MONTHS[(pr?.month as number) - 1]} {pr?.year as number}</td>
                      <td className="px-5 py-3 text-ink-600">{formatCurrency(i.total_earnings as number)}</td>
                      <td className="px-5 py-3 text-ink-600">{formatCurrency(i.total_deductions as number)}</td>
                      <td className="px-5 py-3 font-semibold text-ink-900">{formatCurrency(i.net_pay as number)}</td>
                      <td className="px-5 py-3 text-right"><Button variant="outline" onClick={() => download(i.id as number, label)}><Download size={14} /> PDF</Button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Pagination meta={meta} page={page} onChange={setPage} />
    </div>
  );
}
