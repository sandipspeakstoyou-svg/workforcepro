"use client";

import { useState } from "react";
import { api, apiError, fieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, EmptyState, TableSkeleton } from "@/components/ui/Misc";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { StatCard } from "@/components/ui/StatCard";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Textarea, Select } from "@/components/ui/Field";
import { Pagination, PageMeta } from "@/components/ui/Pagination";
import { CalendarDays, Plus, Check, X, Wallet, Hourglass } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface Balance {
  id: number;
  allocated: number | string;
  used: number | string;
  pending: number | string;
  available: number | string;
  leave_type: { id: number; name: string; code: string } | null;
}

export default function LeavePage() {
  const { can } = useAuth();
  const { success, error } = useToast();
  // Approvers (manager/HR/admin) see the company-wide list and action buttons;
  // plain employees (who also hold leave.view) see only their own leaves.
  const canApprove = can("leave.approve");
  const isAdmin = canApprove;
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");

  const balancesQ = useFetch(async () => (await api.get("/leave/balances")).data.data as Balance[], []);
  const typesQ = useFetch(async () => (await api.get("/leave/types")).data, []);
  const listQ = useFetch(
    async () => {
      const params = new URLSearchParams({ page: String(page), per_page: "15" });
      if (status) params.set("filter[status]", status);
      return (await api.get(`${isAdmin ? "/leave" : "/leave/me"}?${params.toString()}`)).data;
    },
    [isAdmin, page, status]
  );

  const balances: Balance[] = balancesQ.data ?? [];
  const leaveTypes: Record<string, unknown>[] = typesQ.data?.data ?? [];
  const rows: Record<string, unknown>[] = listQ.data?.data ?? [];
  const meta = listQ.data?.meta as PageMeta | undefined;

  const totalAllocated = balances.reduce((s, b) => s + Number(b.allocated ?? 0), 0);
  const totalUsed = balances.reduce((s, b) => s + Number(b.used ?? 0), 0);
  const totalPending = balances.reduce((s, b) => s + Number(b.pending ?? 0), 0);

  const reloadAll = () => {
    balancesQ.reload();
    listQ.reload();
  };

  const act = async (id: number, kind: "approve" | "reject") => {
    try {
      if (kind === "reject") {
        const reason = window.prompt("Reason for rejection (optional):") ?? "";
        await api.post(`/leave/${id}/reject`, { rejection_reason: reason });
        success("Leave rejected.");
      } else {
        await api.post(`/leave/${id}/approve`);
        success("Leave approved.");
      }
      reloadAll();
    } catch (err) {
      error(apiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Leave"
        subtitle={isAdmin ? "Review and manage team leave requests." : "Apply for leave and track your balances."}
        action={<Button onClick={() => setOpen(true)}><Plus size={16} /> Apply for Leave</Button>}
      />

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <StatCard label="Allocated" value={totalAllocated} icon={<Wallet size={22} />} tone="brand" hint="Total days this year" />
        <StatCard label="Used" value={totalUsed} icon={<CalendarDays size={22} />} tone="emerald" hint="Days taken" />
        <StatCard label="Pending" value={totalPending} icon={<Hourglass size={22} />} tone="amber" hint="Awaiting approval" />
      </div>

      <Card className="mb-6">
        <div className="p-4 flex flex-wrap items-center gap-3">
          <div className="w-44">
            <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>
        </div>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader title="Leave Requests" subtitle={isAdmin ? "Company-wide requests." : "Your recent requests."} />
          {listQ.loading ? (
            <TableSkeleton cols={isAdmin ? 7 : 6} />
          ) : rows.length === 0 ? (
            <EmptyState icon={<CalendarDays size={24} />} title="No leave requests" subtitle="Apply for leave to see it listed here." action={<Button onClick={() => setOpen(true)}><Plus size={16} /> Apply for Leave</Button>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-ink-500 border-b border-[var(--border)]">
                    {isAdmin && <th className="px-5 py-3 font-medium">Employee</th>}
                    <th className="px-5 py-3 font-medium">Type</th>
                    <th className="px-5 py-3 font-medium">From</th>
                    <th className="px-5 py-3 font-medium">To</th>
                    <th className="px-5 py-3 font-medium">Days</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    {canApprove && <th className="px-5 py-3 font-medium">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {rows.map((l) => {
                    const emp = l.employee as Record<string, unknown> | null;
                    const type = l.leave_type as Record<string, unknown> | null;
                    const status = l.status as string;
                    return (
                      <tr key={l.id as number} className="hover:bg-ink-50/60">
                        {isAdmin && <td className="px-5 py-3 text-ink-800 font-medium">{(emp?.name as string) ?? "—"}</td>}
                        <td className="px-5 py-3 text-ink-700">{(type?.name as string) ?? "—"}</td>
                        <td className="px-5 py-3 text-ink-600">{formatDate(l.from_date as string)}</td>
                        <td className="px-5 py-3 text-ink-600">{formatDate(l.to_date as string)}</td>
                        <td className="px-5 py-3 text-ink-600">{(l.days as number) ?? 0}{l.is_half_day ? " (½)" : ""}</td>
                        <td className="px-5 py-3"><StatusBadge value={status} /></td>
                        {canApprove && (
                          <td className="px-5 py-3">
                            {status === "pending" ? (
                              <div className="flex gap-2">
                                <Button variant="outline" onClick={() => act(l.id as number, "approve")}><Check size={14} /> Approve</Button>
                                <Button variant="danger" onClick={() => act(l.id as number, "reject")}><X size={14} /> Reject</Button>
                              </div>
                            ) : (
                              <span className="text-ink-400">—</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="px-5 pb-5">
            <Pagination meta={meta} page={page} onChange={setPage} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Balances" subtitle="Allocation by leave type." />
          {balancesQ.loading ? (
            <TableSkeleton cols={2} rows={4} />
          ) : balances.length === 0 ? (
            <EmptyState icon={<Wallet size={24} />} title="No balances" subtitle="Leave balances appear once allocated." />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {balances.map((b) => (
                <li key={b.id} className="px-5 py-4">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-ink-800">{b.leave_type?.name ?? "—"}</p>
                    <span className="text-sm text-ink-500">{Number(b.available ?? 0)} left</span>
                  </div>
                  <div className="mt-1 flex gap-4 text-xs text-ink-500">
                    <span>Allocated {Number(b.allocated ?? 0)}</span>
                    <span>Used {Number(b.used ?? 0)}</span>
                    <span>Pending {Number(b.pending ?? 0)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <ApplyModal
        open={open}
        onClose={() => setOpen(false)}
        leaveTypes={leaveTypes}
        onSaved={() => { setOpen(false); reloadAll(); success("Leave applied."); }}
        onError={error}
      />
    </div>
  );
}

function ApplyModal({
  open,
  onClose,
  leaveTypes,
  onSaved,
  onError,
}: {
  open: boolean;
  onClose: () => void;
  leaveTypes: Record<string, unknown>[];
  onSaved: () => void;
  onError: (m: string) => void;
}) {
  const [form, setForm] = useState({ leave_type_id: "", from_date: "", to_date: "", is_half_day: false, reason: "" });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      await api.post("/leave/apply", {
        leave_type_id: Number(form.leave_type_id),
        from_date: form.from_date,
        to_date: form.to_date,
        is_half_day: form.is_half_day,
        reason: form.reason || null,
      });
      onSaved();
      setForm({ leave_type_id: "", from_date: "", to_date: "", is_half_day: false, reason: "" });
    } catch (err) {
      setErrors(fieldErrors(err));
      onError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Apply for Leave">
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Field label="Leave Type" error={errors.leave_type_id?.[0]}>
            <Select value={form.leave_type_id} onChange={(e) => set("leave_type_id", e.target.value)} required>
              <option value="">Select…</option>
              {leaveTypes.map((t) => (
                <option key={t.id as number} value={t.id as number}>{t.name as string}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="From Date" error={errors.from_date?.[0]}>
          <Input type="date" value={form.from_date} onChange={(e) => set("from_date", e.target.value)} required />
        </Field>
        <Field label="To Date" error={errors.to_date?.[0]}>
          <Input type="date" value={form.to_date} onChange={(e) => set("to_date", e.target.value)} required />
        </Field>
        <label className="flex items-center gap-2 text-sm text-ink-600 sm:col-span-2">
          <input type="checkbox" checked={form.is_half_day} onChange={(e) => set("is_half_day", e.target.checked)} className="rounded" /> Half day
        </label>
        <div className="sm:col-span-2">
          <Field label="Reason" error={errors.reason?.[0]}>
            <Textarea value={form.reason} onChange={(e) => set("reason", e.target.value)} placeholder="Optional note for your approver…" />
          </Field>
        </div>
        <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Submit Request</Button>
        </div>
      </form>
    </Modal>
  );
}
