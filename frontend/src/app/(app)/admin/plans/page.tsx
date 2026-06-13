"use client";

import { useState } from "react";
import { api, apiError, fieldErrors } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, EmptyState, PageLoader } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { ShieldCheck, Plus, Pencil, Trash2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

const FEATURES: { key: string; label: string }[] = [
  { key: "payroll_enabled", label: "Payroll" },
  { key: "attendance_enabled", label: "Attendance" },
  { key: "leave_enabled", label: "Leave" },
  { key: "pf_enabled", label: "PF" },
  { key: "esic_enabled", label: "ESIC" },
  { key: "pt_enabled", label: "PT" },
  { key: "project_management_enabled", label: "Projects" },
  { key: "daily_updates_enabled", label: "Daily Updates" },
  { key: "productivity_tracking_enabled", label: "Productivity" },
];

export default function AdminPlansPage() {
  const { success, error } = useToast();
  const [modal, setModal] = useState<{ open: boolean; plan: Record<string, unknown> | null }>({ open: false, plan: null });
  const [deleting, setDeleting] = useState<number | null>(null);

  const { data, loading, reload } = useFetch(async () => (await api.get("/admin/plans")).data, []);
  const plans: Record<string, unknown>[] = data?.data ?? [];

  const remove = async (id: number) => {
    if (!window.confirm("Delete this plan? This action cannot be undone.")) return;
    setDeleting(id);
    try {
      await api.delete(`/admin/plans/${id}`);
      success("Plan deleted.");
      reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Plans"
        subtitle="Subscription plans available to tenant companies."
        action={<Button onClick={() => setModal({ open: true, plan: null })}><Plus size={16} /> New Plan</Button>}
      />

      {loading ? (
        <PageLoader />
      ) : plans.length === 0 ? (
        <Card><EmptyState icon={<ShieldCheck size={24} />} title="No plans yet" subtitle="Create your first subscription plan." action={<Button onClick={() => setModal({ open: true, plan: null })}><Plus size={16} /> New Plan</Button>} /></Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {plans.map((p) => (
            <Card key={p.id as number} className="p-5 flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-ink-900">{p.name as string}</h3>
                  {p.is_active ? null : <span className="badge bg-ink-100 text-ink-600 mt-1">Inactive</span>}
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" className="px-2" onClick={() => setModal({ open: true, plan: p })}><Pencil size={15} /></Button>
                  <Button variant="ghost" className="px-2 text-rose-600" loading={deleting === (p.id as number)} onClick={() => remove(p.id as number)}><Trash2 size={15} /></Button>
                </div>
              </div>

              <div className="mt-3">
                <p className="text-2xl font-bold text-ink-900 tracking-tight">{formatCurrency(p.monthly_price as number)}<span className="text-sm font-normal text-ink-400">/mo</span></p>
                <p className="text-sm text-ink-500">{formatCurrency(p.yearly_price as number)} / year</p>
              </div>

              <div className="mt-3 flex gap-4 text-sm text-ink-600">
                <span>{(p.employee_limit as number) ?? 0} employees</span>
                <span>{(p.branch_limit as number) ?? 0} branches</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {FEATURES.filter((f) => p[f.key]).map((f) => (
                  <span key={f.key} className="badge bg-emerald-50 text-emerald-700">{f.label}</span>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      <PlanModal
        open={modal.open}
        plan={modal.plan}
        onClose={() => setModal({ open: false, plan: null })}
        onSaved={() => { setModal({ open: false, plan: null }); reload(); success(modal.plan ? "Plan updated." : "Plan created."); }}
        onError={error}
      />
    </div>
  );
}

const emptyForm = {
  name: "", description: "", monthly_price: "", yearly_price: "", employee_limit: "", branch_limit: "",
  storage_limit_mb: "", trial_days: "",
  payroll_enabled: false, attendance_enabled: false, leave_enabled: false, pf_enabled: false,
  esic_enabled: false, pt_enabled: false, project_management_enabled: false, daily_updates_enabled: false,
  productivity_tracking_enabled: false, is_active: true,
};

function PlanModal({ open, plan, onClose, onSaved, onError }: { open: boolean; plan: Record<string, unknown> | null; onClose: () => void; onSaved: () => void; onError: (m: string) => void }) {
  const [form, setForm] = useState<typeof emptyForm>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const [syncedId, setSyncedId] = useState<number | null>(null);
  const setText = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const setBool = (k: string, v: boolean) => setForm((f) => ({ ...f, [k]: v }));

  // Sync incoming plan into the form when the modal opens for a different record.
  const currentId = (plan?.id as number) ?? null;
  if (open && currentId !== syncedId) {
    setSyncedId(currentId);
    if (plan) {
      setForm({
        name: String(plan.name ?? ""),
        description: String(plan.description ?? ""),
        monthly_price: String(plan.monthly_price ?? ""),
        yearly_price: String(plan.yearly_price ?? ""),
        employee_limit: String(plan.employee_limit ?? ""),
        branch_limit: String(plan.branch_limit ?? ""),
        storage_limit_mb: String(plan.storage_limit_mb ?? ""),
        trial_days: String(plan.trial_days ?? ""),
        payroll_enabled: Boolean(plan.payroll_enabled),
        attendance_enabled: Boolean(plan.attendance_enabled),
        leave_enabled: Boolean(plan.leave_enabled),
        pf_enabled: Boolean(plan.pf_enabled),
        esic_enabled: Boolean(plan.esic_enabled),
        pt_enabled: Boolean(plan.pt_enabled),
        project_management_enabled: Boolean(plan.project_management_enabled),
        daily_updates_enabled: Boolean(plan.daily_updates_enabled),
        productivity_tracking_enabled: Boolean(plan.productivity_tracking_enabled),
        is_active: plan.is_active === undefined ? true : Boolean(plan.is_active),
      });
    } else {
      setForm(emptyForm);
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    const payload = {
      name: form.name,
      description: form.description,
      monthly_price: Number(form.monthly_price),
      yearly_price: Number(form.yearly_price),
      employee_limit: Number(form.employee_limit),
      branch_limit: Number(form.branch_limit),
      storage_limit_mb: Number(form.storage_limit_mb),
      trial_days: Number(form.trial_days),
      payroll_enabled: form.payroll_enabled,
      attendance_enabled: form.attendance_enabled,
      leave_enabled: form.leave_enabled,
      pf_enabled: form.pf_enabled,
      esic_enabled: form.esic_enabled,
      pt_enabled: form.pt_enabled,
      project_management_enabled: form.project_management_enabled,
      daily_updates_enabled: form.daily_updates_enabled,
      productivity_tracking_enabled: form.productivity_tracking_enabled,
      is_active: form.is_active,
    };
    try {
      if (plan) await api.put(`/admin/plans/${plan.id}`, payload);
      else await api.post("/admin/plans", payload);
      onSaved();
    } catch (err) {
      setErrors(fieldErrors(err));
      onError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={plan ? "Edit Plan" : "New Plan"} size="lg">
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
        <Field label="Name" error={errors.name?.[0]}><Input value={form.name} onChange={(e) => setText("name", e.target.value)} required /></Field>
        <Field label="Trial Days" error={errors.trial_days?.[0]}><Input type="number" value={form.trial_days} onChange={(e) => setText("trial_days", e.target.value)} /></Field>
        <div className="sm:col-span-2">
          <Field label="Description" error={errors.description?.[0]}><Textarea value={form.description} onChange={(e) => setText("description", e.target.value)} /></Field>
        </div>
        <Field label="Monthly Price" error={errors.monthly_price?.[0]}><Input type="number" step="any" value={form.monthly_price} onChange={(e) => setText("monthly_price", e.target.value)} /></Field>
        <Field label="Yearly Price" error={errors.yearly_price?.[0]}><Input type="number" step="any" value={form.yearly_price} onChange={(e) => setText("yearly_price", e.target.value)} /></Field>
        <Field label="Employee Limit" error={errors.employee_limit?.[0]}><Input type="number" value={form.employee_limit} onChange={(e) => setText("employee_limit", e.target.value)} /></Field>
        <Field label="Branch Limit" error={errors.branch_limit?.[0]}><Input type="number" value={form.branch_limit} onChange={(e) => setText("branch_limit", e.target.value)} /></Field>
        <Field label="Storage Limit (MB)" error={errors.storage_limit_mb?.[0]}><Input type="number" value={form.storage_limit_mb} onChange={(e) => setText("storage_limit_mb", e.target.value)} /></Field>

        <div className="sm:col-span-2">
          <label className="label">Features</label>
          <div className="grid sm:grid-cols-3 gap-2.5">
            {FEATURES.map((f) => (
              <label key={f.key} className="flex items-center gap-2 text-sm text-ink-600">
                <input type="checkbox" className="rounded" checked={form[f.key as keyof typeof form] as boolean} onChange={(e) => setBool(f.key, e.target.checked)} />
                {f.label}
              </label>
            ))}
            <label className="flex items-center gap-2 text-sm text-ink-600">
              <input type="checkbox" className="rounded" checked={form.is_active} onChange={(e) => setBool("is_active", e.target.checked)} />
              Active
            </label>
          </div>
        </div>

        <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>{plan ? "Save Changes" : "Create Plan"}</Button>
        </div>
      </form>
    </Modal>
  );
}
