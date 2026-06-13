"use client";

import { useState } from "react";
import { api, apiError } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, EmptyState, TableSkeleton } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { formatCurrency } from "@/lib/utils";
import { Building2, Search, CreditCard } from "lucide-react";

interface Plan {
  id: number;
  name: string;
  monthly_price?: number | string | null;
  yearly_price?: number | string | null;
}

interface AssignTarget {
  id: number;
  name: string;
}

export default function AdminCompaniesPage() {
  const { success, error } = useToast();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [updating, setUpdating] = useState<number | null>(null);
  const [assignTarget, setAssignTarget] = useState<AssignTarget | null>(null);

  const { data, loading, reload } = useFetch(
    async () => (await api.get(`/admin/companies?search=${encodeURIComponent(search)}&page=${page}&per_page=10`)).data,
    [search, page]
  );

  const companies: Record<string, unknown>[] = data?.data ?? [];
  const meta = data?.meta as Record<string, number> | undefined;

  const updateStatus = async (id: number, status: string) => {
    setUpdating(id);
    try {
      await api.post(`/admin/companies/${id}/status`, { status });
      success("Company status updated.");
      reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div>
      <PageHeader title="Companies" subtitle="Manage tenant companies and their status." />

      <Card>
        <div className="p-4 border-b border-[var(--border)]">
          <div className="relative max-w-xs">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search companies…" className="pl-10" />
          </div>
        </div>

        {loading ? (
          <TableSkeleton cols={6} />
        ) : companies.length === 0 ? (
          <EmptyState icon={<Building2 size={24} />} title="No companies found" subtitle="No tenants match your search." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-500 border-b border-[var(--border)]">
                  <th className="px-5 py-3 font-medium">Company</th>
                  <th className="px-5 py-3 font-medium">Code</th>
                  <th className="px-5 py-3 font-medium">Employees</th>
                  <th className="px-5 py-3 font-medium">Plan</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {companies.map((c) => {
                  const sub = c.active_subscription as Record<string, unknown> | undefined;
                  const plan = (c.plan as string) ?? (sub?.plan as string) ?? ((sub?.plan as Record<string, unknown>)?.name as string) ?? "—";
                  return (
                    <tr key={c.id as number} className="hover:bg-ink-50/60">
                      <td className="px-5 py-3 font-medium text-ink-900">{c.name as string}</td>
                      <td className="px-5 py-3 font-mono text-ink-600">{c.company_code as string}</td>
                      <td className="px-5 py-3 text-ink-600">{(c.employees_count as number) ?? 0}</td>
                      <td className="px-5 py-3 text-ink-600">{plan}</td>
                      <td className="px-5 py-3">
                        <Select
                          value={(c.status as string) ?? "active"}
                          disabled={updating === (c.id as number)}
                          onChange={(e) => updateStatus(c.id as number, e.target.value)}
                          className="w-36"
                        >
                          <option value="active">Active</option>
                          <option value="suspended">Suspended</option>
                          <option value="inactive">Inactive</option>
                        </Select>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button
                          variant="outline"
                          onClick={() => setAssignTarget({ id: c.id as number, name: c.name as string })}
                        >
                          <CreditCard size={14} /> Assign Plan
                        </Button>
                      </td>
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

      <AssignPlanModal target={assignTarget} onClose={() => setAssignTarget(null)} onSaved={reload} />
    </div>
  );
}

/* ---------------------------------------------------- Assign / Renew Plan */

function AssignPlanModal({
  target,
  onClose,
  onSaved,
}: {
  target: AssignTarget | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { success, error } = useToast();
  const [planId, setPlanId] = useState("");
  const [billingCycle, setBillingCycle] = useState("monthly");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: plans, loading } = useFetch(
    async () => (await api.get("/admin/plans")).data.data as Plan[],
    []
  );

  const planList = plans ?? [];
  const selectedPlan = planList.find((p) => String(p.id) === planId);

  const reset = () => {
    setPlanId("");
    setBillingCycle("monthly");
    setAmount("");
  };

  const close = () => {
    reset();
    onClose();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target || !planId) return;
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        plan_id: Number(planId),
        billing_cycle: billingCycle,
      };
      if (amount.trim() !== "") payload.amount = Number(amount);
      const res = await api.post(`/admin/companies/${target.id}/subscription`, payload);
      success(String((res.data as Record<string, unknown>)?.message ?? "Plan assigned."));
      reset();
      onClose();
      onSaved();
    } catch (err) {
      error(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={!!target} onClose={close} title={target ? `Assign / Renew Plan — ${target.name}` : "Assign / Renew Plan"} size="sm">
      {loading ? (
        <TableSkeleton rows={3} cols={1} />
      ) : (
        <form onSubmit={submit} className="grid gap-4">
          <Field label="Plan">
            <Select value={planId} onChange={(e) => setPlanId(e.target.value)} required>
              <option value="" disabled>
                Select a plan…
              </option>
              {planList.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Billing Cycle">
            <Select value={billingCycle} onChange={(e) => setBillingCycle(e.target.value)}>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
              <option value="trial">Trial</option>
            </Select>
          </Field>

          <Field
            label="Amount"
            hint={
              selectedPlan
                ? `Plan price: ${formatCurrency(billingCycle === "yearly" ? selectedPlan.yearly_price : selectedPlan.monthly_price)}. Leave blank to use it.`
                : "Optional — leave blank to auto-fill from the plan."
            }
          >
            <Input
              type="number"
              min={0}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="auto from plan"
            />
          </Field>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" loading={saving} disabled={!planId}>
              <CreditCard size={14} /> Assign Plan
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
