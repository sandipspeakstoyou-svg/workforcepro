"use client";

import { useState } from "react";
import { api, apiError, fieldErrors } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, EmptyState, TableSkeleton } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { StatCard } from "@/components/ui/StatCard";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { Wallet, IndianRupee, AlertCircle, Lock, Plus, Pencil, Trash2, Search } from "lucide-react";
import { formatDate, formatCurrency } from "@/lib/utils";

const VIEW_ROLES = ["company_admin", "hr_manager", "accounts", "coordinator", "manager"];
const EDIT_ROLES = ["company_admin", "hr_manager", "accounts"];

interface Totals {
  contract_value?: number | string | null;
  received?: number | string | null;
  due?: number | string | null;
}
interface ProjectRow {
  id: number;
  name?: string | null;
  client_name?: string | null;
  status?: string | null;
  contract_value?: number | string | null;
  received?: number | string | null;
  due?: number | string | null;
  payment_status?: string | null;
  phases?: number | null;
}
interface FinanceResponse {
  projects: ProjectRow[];
  totals: Totals;
}
interface Phase {
  id: number;
  title?: string | null;
  amount?: number | string | null;
  received_amount?: number | string | null;
  due_amount?: number | string | null;
  status?: string | null;
  due_date?: string | null;
  paid_at?: string | null;
  note?: string | null;
  recorder?: { id: number; name?: string | null } | null;
}
interface Rollup {
  contract_value?: number | string | null;
  received?: number | string | null;
  due?: number | string | null;
  payment_status?: string | null;
}
interface PaymentsResponse {
  project: { id: number; name?: string | null; payment_status?: string | null };
  phases: Phase[];
  rollup: Rollup;
}

export default function FinancePage() {
  const { user } = useAuth();
  const role = user?.role ?? "";
  const canView = VIEW_ROLES.includes(role);
  const canEdit = EDIT_ROLES.includes(role);

  const { data, loading, reload } = useFetch<FinanceResponse>(
    async () => (await api.get("/finance/projects")).data.data as FinanceResponse,
    []
  );

  const [active, setActive] = useState<ProjectRow | null>(null);
  const [search, setSearch] = useState("");

  if (!canView) {
    return (
      <div>
        <PageHeader title="Project Payments" subtitle="Track contract value, received and outstanding dues." />
        <Card>
          <EmptyState
            icon={<Lock size={24} />}
            title="Access restricted"
            subtitle="You don't have permission to view project finance. Contact your administrator for access."
          />
        </Card>
      </div>
    );
  }

  const allProjects = data?.projects ?? [];
  const totals = data?.totals ?? {};
  const q = search.trim().toLowerCase();
  const projects = q
    ? allProjects.filter(
        (p) =>
          (p.name ?? "").toLowerCase().includes(q) ||
          (p.client_name ?? "").toLowerCase().includes(q)
      )
    : allProjects;

  return (
    <div>
      <PageHeader title="Project Payments" subtitle="Track contract value, received and outstanding dues." />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Contract Value"
          value={formatCurrency(totals.contract_value)}
          icon={<Wallet size={22} />}
          tone="brand"
        />
        <StatCard
          label="Received"
          value={formatCurrency(totals.received)}
          icon={<IndianRupee size={22} />}
          tone="emerald"
        />
        <StatCard
          label="Outstanding Due"
          value={formatCurrency(totals.due)}
          icon={<AlertCircle size={22} />}
          tone="rose"
        />
      </div>

      <Card className="mb-6">
        <div className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects…"
              className="pl-10"
            />
          </div>
        </div>
      </Card>

      <Card>
        {loading ? (
          <TableSkeleton cols={6} />
        ) : projects.length === 0 ? (
          <EmptyState
            icon={<Wallet size={24} />}
            title="No projects yet"
            subtitle="Projects with contract values will appear here for payment tracking."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-left text-ink-500">
                  <th className="px-5 py-3 font-medium">Project</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Contract</th>
                  <th className="px-5 py-3 font-medium text-right">Received</th>
                  <th className="px-5 py-3 font-medium text-right">Due</th>
                  <th className="px-5 py-3 font-medium">Payment</th>
                  <th className="px-5 py-3 font-medium text-center">Phases</th>
                  <th className="px-5 py-3 font-medium text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {projects.map((p) => (
                  <tr key={p.id} className="hover:bg-ink-50/60">
                    <td className="px-5 py-3">
                      <p className="font-medium text-ink-900">{p.name ?? "—"}</p>
                      <p className="text-xs text-ink-500">{p.client_name ?? "—"}</p>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge value={p.status ?? undefined} />
                    </td>
                    <td className="px-5 py-3 text-right text-ink-700">{formatCurrency(p.contract_value)}</td>
                    <td className="px-5 py-3 text-right font-medium text-emerald-600">{formatCurrency(p.received)}</td>
                    <td className="px-5 py-3 text-right font-bold text-rose-600">{formatCurrency(p.due)}</td>
                    <td className="px-5 py-3">
                      <StatusBadge value={p.payment_status ?? undefined} />
                    </td>
                    <td className="px-5 py-3 text-center text-ink-600">{p.phases ?? 0}</td>
                    <td className="px-5 py-3 text-right">
                      <Button variant="outline" onClick={() => setActive(p)}>
                        {canEdit ? "Manage" : "View"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {active && (
        <PaymentsModal
          project={active}
          canEdit={canEdit}
          onClose={() => setActive(null)}
          onChanged={() => reload()}
        />
      )}
    </div>
  );
}

/* ----------------------------------------------------------- Payments Modal */

const emptyPhaseForm = { title: "", amount: "", received_amount: "", due_date: "", note: "" };
type PhaseForm = typeof emptyPhaseForm;

function PaymentsModal({
  project,
  canEdit,
  onClose,
  onChanged,
}: {
  project: ProjectRow;
  canEdit: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { success, error } = useToast();
  const { data, loading, reload } = useFetch<PaymentsResponse>(
    async () => (await api.get(`/projects/${project.id}/payments`)).data.data as PaymentsResponse,
    [project.id]
  );

  const [form, setForm] = useState<PhaseForm>(emptyPhaseForm);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Phase | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const set = (k: keyof PhaseForm, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const phases = data?.phases ?? [];
  const rollup = data?.rollup ?? {};

  const refreshAll = () => {
    reload();
    onChanged();
  };

  const resetForm = () => {
    setForm(emptyPhaseForm);
    setEditing(null);
    setErrors({});
  };

  const startEdit = (p: Phase) => {
    setEditing(p);
    setErrors({});
    setForm({
      title: String(p.title ?? ""),
      amount: p.amount != null ? String(p.amount) : "",
      received_amount: p.received_amount != null ? String(p.received_amount) : "",
      due_date: p.due_date ? String(p.due_date).slice(0, 10) : "",
      note: String(p.note ?? ""),
    });
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const payload: Record<string, unknown> = {
        title: form.title,
        amount: form.amount ? Number(form.amount) : 0,
      };
      if (form.received_amount !== "") payload.received_amount = Number(form.received_amount);
      if (form.due_date) payload.due_date = form.due_date;
      if (form.note) payload.note = form.note;

      if (editing) {
        await api.put(`/project-payments/${editing.id}`, payload);
        success("Payment phase updated.");
      } else {
        await api.post(`/projects/${project.id}/payments`, payload);
        success("Payment phase added.");
      }
      resetForm();
      refreshAll();
    } catch (err) {
      setErrors(fieldErrors(err));
      error(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: Phase) => {
    if (!window.confirm(`Delete payment phase "${p.title ?? ""}"? This cannot be undone.`)) return;
    setBusyId(p.id);
    try {
      await api.delete(`/project-payments/${p.id}`);
      success("Payment phase deleted.");
      if (editing?.id === p.id) resetForm();
      refreshAll();
    } catch (err) {
      error(apiError(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal open onClose={onClose} title={project.name ?? "Project Payments"} size="lg">
      {loading ? (
        <TableSkeleton rows={4} cols={4} />
      ) : (
        <div className="space-y-6">
          {/* Rollup */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <RollupStat label="Contract" value={formatCurrency(rollup.contract_value)} />
            <RollupStat label="Received" value={formatCurrency(rollup.received)} tone="emerald" />
            <RollupStat label="Due" value={formatCurrency(rollup.due)} tone="rose" />
            <div className="rounded-xl border border-[var(--border)] bg-ink-50/50 px-4 py-3">
              <p className="text-xs text-ink-500">Payment Status</p>
              <div className="mt-1.5">
                <StatusBadge value={rollup.payment_status ?? undefined} />
              </div>
            </div>
          </div>

          {/* Phases list */}
          <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-ink-50/60 text-left text-ink-500">
                  <th className="px-4 py-2.5 font-medium">Phase</th>
                  <th className="px-4 py-2.5 font-medium text-right">Amount</th>
                  <th className="px-4 py-2.5 font-medium text-right">Received</th>
                  <th className="px-4 py-2.5 font-medium text-right">Due</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Due Date</th>
                  {canEdit && <th className="px-4 py-2.5 font-medium text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {phases.length === 0 ? (
                  <tr>
                    <td colSpan={canEdit ? 7 : 6} className="px-4 py-8 text-center text-ink-400">
                      No payment phases recorded yet.
                    </td>
                  </tr>
                ) : (
                  phases.map((p) => (
                    <tr key={p.id} className="align-top hover:bg-ink-50/40">
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink-800">{p.title ?? "—"}</p>
                        {p.note && <p className="text-xs text-ink-500">{p.note}</p>}
                        {p.recorder?.name && (
                          <p className="mt-0.5 text-xs text-ink-400">by {p.recorder.name}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-ink-700">{formatCurrency(p.amount)}</td>
                      <td className="px-4 py-3 text-right text-emerald-600">{formatCurrency(p.received_amount)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-rose-600">
                        {formatCurrency(p.due_amount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge value={p.status ?? undefined} />
                      </td>
                      <td className="px-4 py-3 text-ink-600">{formatDate(p.due_date)}</td>
                      {canEdit && (
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => startEdit(p)}
                              className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-700"
                              title="Edit"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => remove(p)}
                              disabled={busyId === p.id}
                              className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 disabled:opacity-50"
                              title="Delete"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Add / edit form */}
          {canEdit ? (
            <form onSubmit={submit} className="rounded-xl border border-[var(--border)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="font-semibold text-ink-800">
                  {editing ? "Edit Payment Phase" : "Add Payment Phase"}
                </h4>
                {editing && (
                  <Button type="button" variant="ghost" onClick={resetForm}>
                    Cancel edit
                  </Button>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Title" error={errors.title?.[0]}>
                  <Input
                    value={form.title}
                    onChange={(e) => set("title", e.target.value)}
                    placeholder="e.g. Advance, Milestone 1"
                    required
                  />
                </Field>
                <Field label="Amount" error={errors.amount?.[0]}>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => set("amount", e.target.value)}
                    required
                  />
                </Field>
                <Field label="Received Amount" error={errors.received_amount?.[0]}>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.received_amount}
                    onChange={(e) => set("received_amount", e.target.value)}
                  />
                </Field>
                <Field label="Due Date" error={errors.due_date?.[0]}>
                  <Input type="date" value={form.due_date} onChange={(e) => set("due_date", e.target.value)} />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Note" error={errors.note?.[0]}>
                    <Textarea value={form.note} onChange={(e) => set("note", e.target.value)} />
                  </Field>
                </div>
              </div>
              <p className="mt-3 text-xs text-ink-400">
                Partial payments auto-set the status to Partial and compute the due amount for follow-up.
              </p>
              <div className="mt-3 flex justify-end">
                <Button type="submit" loading={saving}>
                  {editing ? <Pencil size={14} /> : <Plus size={14} />}
                  {editing ? "Update Phase" : "Add Phase"}
                </Button>
              </div>
            </form>
          ) : (
            <p className="text-xs text-ink-400">
              Partial payments auto-set the status to Partial and compute the due amount for follow-up.
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}

function RollupStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "emerald" | "rose";
}) {
  const color = tone === "emerald" ? "text-emerald-600" : tone === "rose" ? "text-rose-600" : "text-ink-900";
  return (
    <div className="rounded-xl border border-[var(--border)] bg-ink-50/50 px-4 py-3">
      <p className="text-xs text-ink-500">{label}</p>
      <p className={`mt-1 text-lg font-bold ${color}`}>{value}</p>
    </div>
  );
}
