"use client";

import { useState } from "react";
import { api, apiError, fieldErrors } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, EmptyState, TableSkeleton } from "@/components/ui/Misc";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Select } from "@/components/ui/Field";
import { Building2, Layers, Briefcase, Landmark, Plus, MapPin } from "lucide-react";

type Tab = "branches" | "departments" | "designations" | "statutory";

const TABS: { key: Tab; label: string; icon: React.ReactNode }[] = [
  { key: "branches", label: "Branches", icon: <Building2 size={16} /> },
  { key: "departments", label: "Departments", icon: <Layers size={16} /> },
  { key: "designations", label: "Designations", icon: <Briefcase size={16} /> },
  { key: "statutory", label: "Statutory", icon: <Landmark size={16} /> },
];

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>("branches");

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your company structure and statutory configuration." />

      <div className="flex flex-wrap gap-2 mb-6">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={
              tab === t.key
                ? "btn-primary"
                : "btn-outline"
            }
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {tab === "branches" && <BranchesTab />}
      {tab === "departments" && <DepartmentsTab />}
      {tab === "designations" && <DesignationsTab />}
      {tab === "statutory" && <StatutoryTab />}
    </div>
  );
}

/* ------------------------------------------------------------------ Branches */

function BranchesTab() {
  const { success, error } = useToast();
  const [open, setOpen] = useState(false);

  const { data, loading, reload } = useFetch(async () => (await api.get("/branches")).data, []);
  const branches: Record<string, unknown>[] = data?.data ?? [];

  return (
    <Card>
      <CardHeader
        title="Branches"
        subtitle="Office locations and their geo-fencing radius."
        action={<Button onClick={() => setOpen(true)}><Plus size={16} /> Add Branch</Button>}
      />

      {loading ? (
        <TableSkeleton cols={4} />
      ) : branches.length === 0 ? (
        <EmptyState icon={<Building2 size={24} />} title="No branches yet" subtitle="Add your first office location." action={<Button onClick={() => setOpen(true)}><Plus size={16} /> Add Branch</Button>} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink-500 border-b border-[var(--border)]">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">City</th>
                <th className="px-5 py-3 font-medium">Radius</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {branches.map((b) => (
                <tr key={b.id as number} className="hover:bg-ink-50/60">
                  <td className="px-5 py-3 font-medium text-ink-900">{b.name as string}</td>
                  <td className="px-5 py-3 text-ink-600">{(b.city as string) ?? "—"}</td>
                  <td className="px-5 py-3 text-ink-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={13} className="text-ink-400" />{(b.attendance_radius as number) ?? 0} m
                    </span>
                  </td>
                  <td className="px-5 py-3"><StatusBadge value={b.status as string} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <BranchModal open={open} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); reload(); success("Branch added."); }} onError={error} />
    </Card>
  );
}

function BranchModal({ open, onClose, onSaved, onError }: { open: boolean; onClose: () => void; onSaved: () => void; onError: (m: string) => void }) {
  const empty = { name: "", code: "", city: "", state: "", pincode: "", attendance_radius: "150", latitude: "", longitude: "" };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      await api.post("/branches", {
        name: form.name,
        code: form.code,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
        attendance_radius: Number(form.attendance_radius),
        latitude: form.latitude ? Number(form.latitude) : null,
        longitude: form.longitude ? Number(form.longitude) : null,
      });
      onSaved();
      setForm(empty);
    } catch (err) {
      setErrors(fieldErrors(err));
      onError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Add Branch">
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
        <Field label="Name" error={errors.name?.[0]}><Input value={form.name} onChange={(e) => set("name", e.target.value)} required /></Field>
        <Field label="Code" error={errors.code?.[0]}><Input value={form.code} onChange={(e) => set("code", e.target.value)} required /></Field>
        <Field label="City" error={errors.city?.[0]}><Input value={form.city} onChange={(e) => set("city", e.target.value)} /></Field>
        <Field label="State" error={errors.state?.[0]}><Input value={form.state} onChange={(e) => set("state", e.target.value)} /></Field>
        <Field label="Pincode" error={errors.pincode?.[0]}><Input value={form.pincode} onChange={(e) => set("pincode", e.target.value)} /></Field>
        <Field label="Attendance Radius (m)" error={errors.attendance_radius?.[0]}><Input type="number" value={form.attendance_radius} onChange={(e) => set("attendance_radius", e.target.value)} /></Field>
        <Field label="Latitude" error={errors.latitude?.[0]}><Input type="number" step="any" value={form.latitude} onChange={(e) => set("latitude", e.target.value)} /></Field>
        <Field label="Longitude" error={errors.longitude?.[0]}><Input type="number" step="any" value={form.longitude} onChange={(e) => set("longitude", e.target.value)} /></Field>
        <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Save Branch</Button>
        </div>
      </form>
    </Modal>
  );
}

/* --------------------------------------------------------------- Departments */

function DepartmentsTab() {
  const { success, error } = useToast();
  const [open, setOpen] = useState(false);

  const { data, loading, reload } = useFetch(async () => (await api.get("/departments")).data, []);
  const branchesQ = useFetch(async () => (await api.get("/branches")).data, []);
  const departments: Record<string, unknown>[] = data?.data ?? [];
  const branches: Record<string, unknown>[] = branchesQ.data?.data ?? [];

  return (
    <Card>
      <CardHeader
        title="Departments"
        subtitle="Organise your workforce into departments."
        action={<Button onClick={() => setOpen(true)}><Plus size={16} /> Add Department</Button>}
      />

      {loading ? (
        <TableSkeleton cols={3} />
      ) : departments.length === 0 ? (
        <EmptyState icon={<Layers size={24} />} title="No departments yet" subtitle="Create your first department." action={<Button onClick={() => setOpen(true)}><Plus size={16} /> Add Department</Button>} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink-500 border-b border-[var(--border)]">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Code</th>
                <th className="px-5 py-3 font-medium">Branch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {departments.map((d) => (
                <tr key={d.id as number} className="hover:bg-ink-50/60">
                  <td className="px-5 py-3 font-medium text-ink-900">{d.name as string}</td>
                  <td className="px-5 py-3 font-mono text-ink-600">{(d.code as string) ?? "—"}</td>
                  <td className="px-5 py-3 text-ink-600">{(d.branch as Record<string, unknown>)?.name as string ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <DepartmentModal open={open} onClose={() => setOpen(false)} branches={branches} onSaved={() => { setOpen(false); reload(); success("Department added."); }} onError={error} />
    </Card>
  );
}

function DepartmentModal({ open, onClose, branches, onSaved, onError }: { open: boolean; onClose: () => void; branches: Record<string, unknown>[]; onSaved: () => void; onError: (m: string) => void }) {
  const empty = { name: "", code: "", branch_id: "" };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      await api.post("/departments", { name: form.name, code: form.code, branch_id: form.branch_id ? Number(form.branch_id) : null });
      onSaved();
      setForm(empty);
    } catch (err) {
      setErrors(fieldErrors(err));
      onError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Add Department">
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
        <Field label="Name" error={errors.name?.[0]}><Input value={form.name} onChange={(e) => set("name", e.target.value)} required /></Field>
        <Field label="Code" error={errors.code?.[0]}><Input value={form.code} onChange={(e) => set("code", e.target.value)} required /></Field>
        <Field label="Branch" error={errors.branch_id?.[0]}>
          <Select value={form.branch_id} onChange={(e) => set("branch_id", e.target.value)}>
            <option value="">Select…</option>
            {branches.map((b) => <option key={b.id as number} value={b.id as number}>{b.name as string}</option>)}
          </Select>
        </Field>
        <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Save Department</Button>
        </div>
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------- Designations */

function DesignationsTab() {
  const { success, error } = useToast();
  const [open, setOpen] = useState(false);

  const { data, loading, reload } = useFetch(async () => (await api.get("/designations")).data, []);
  const departmentsQ = useFetch(async () => (await api.get("/departments")).data, []);
  const designations: Record<string, unknown>[] = data?.data ?? [];
  const departments: Record<string, unknown>[] = departmentsQ.data?.data ?? [];

  return (
    <Card>
      <CardHeader
        title="Designations"
        subtitle="Job titles within each department."
        action={<Button onClick={() => setOpen(true)}><Plus size={16} /> Add Designation</Button>}
      />

      {loading ? (
        <TableSkeleton cols={3} />
      ) : designations.length === 0 ? (
        <EmptyState icon={<Briefcase size={24} />} title="No designations yet" subtitle="Create your first designation." action={<Button onClick={() => setOpen(true)}><Plus size={16} /> Add Designation</Button>} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink-500 border-b border-[var(--border)]">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Code</th>
                <th className="px-5 py-3 font-medium">Department</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {designations.map((d) => (
                <tr key={d.id as number} className="hover:bg-ink-50/60">
                  <td className="px-5 py-3 font-medium text-ink-900">{d.name as string}</td>
                  <td className="px-5 py-3 font-mono text-ink-600">{(d.code as string) ?? "—"}</td>
                  <td className="px-5 py-3 text-ink-600">{(d.department as Record<string, unknown>)?.name as string ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <DesignationModal open={open} onClose={() => setOpen(false)} departments={departments} onSaved={() => { setOpen(false); reload(); success("Designation added."); }} onError={error} />
    </Card>
  );
}

function DesignationModal({ open, onClose, departments, onSaved, onError }: { open: boolean; onClose: () => void; departments: Record<string, unknown>[]; onSaved: () => void; onError: (m: string) => void }) {
  const empty = { name: "", code: "", department_id: "" };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      await api.post("/designations", { name: form.name, code: form.code, department_id: form.department_id ? Number(form.department_id) : null });
      onSaved();
      setForm(empty);
    } catch (err) {
      setErrors(fieldErrors(err));
      onError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Add Designation">
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
        <Field label="Name" error={errors.name?.[0]}><Input value={form.name} onChange={(e) => set("name", e.target.value)} required /></Field>
        <Field label="Code" error={errors.code?.[0]}><Input value={form.code} onChange={(e) => set("code", e.target.value)} required /></Field>
        <Field label="Department" error={errors.department_id?.[0]}>
          <Select value={form.department_id} onChange={(e) => set("department_id", e.target.value)}>
            <option value="">Select…</option>
            {departments.map((d) => <option key={d.id as number} value={d.id as number}>{d.name as string}</option>)}
          </Select>
        </Field>
        <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Save Designation</Button>
        </div>
      </form>
    </Modal>
  );
}

/* ----------------------------------------------------------------- Statutory */

function StatutoryTab() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <PfCard />
      <EsicCard />
    </div>
  );
}

function PfCard() {
  const { success, error } = useToast();
  const { data, loading, reload } = useFetch(async () => (await api.get("/settings/pf")).data.data as Record<string, unknown>, []);
  const [form, setForm] = useState({ employee_contribution: "", employer_contribution: "", eps_percentage: "", wage_ceiling: "" });
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  if (data && !loaded) {
    setForm({
      employee_contribution: String(data.employee_contribution ?? ""),
      employer_contribution: String(data.employer_contribution ?? ""),
      eps_percentage: String(data.eps_percentage ?? ""),
      wage_ceiling: String(data.wage_ceiling ?? ""),
    });
    setLoaded(true);
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/settings/pf", {
        employee_contribution: Number(form.employee_contribution),
        employer_contribution: Number(form.employer_contribution),
        eps_percentage: Number(form.eps_percentage),
        wage_ceiling: Number(form.wage_ceiling),
      });
      success("PF settings saved.");
      reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader title="Provident Fund (PF)" subtitle="EPF contribution configuration." />
      {loading ? (
        <TableSkeleton rows={3} cols={2} />
      ) : (
        <form onSubmit={save} className="p-5 grid sm:grid-cols-2 gap-4">
          <Field label="Employee Contribution (%)"><Input type="number" step="any" value={form.employee_contribution} onChange={(e) => set("employee_contribution", e.target.value)} /></Field>
          <Field label="Employer Contribution (%)"><Input type="number" step="any" value={form.employer_contribution} onChange={(e) => set("employer_contribution", e.target.value)} /></Field>
          <Field label="EPS Percentage (%)"><Input type="number" step="any" value={form.eps_percentage} onChange={(e) => set("eps_percentage", e.target.value)} /></Field>
          <Field label="Wage Ceiling"><Input type="number" step="any" value={form.wage_ceiling} onChange={(e) => set("wage_ceiling", e.target.value)} /></Field>
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" loading={saving}>Save PF Settings</Button>
          </div>
        </form>
      )}
    </Card>
  );
}

function EsicCard() {
  const { success, error } = useToast();
  const { data, loading, reload } = useFetch(async () => (await api.get("/settings/esic")).data.data as Record<string, unknown>, []);
  const [form, setForm] = useState({ employee_percentage: "", employer_percentage: "", eligibility_limit: "" });
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  if (data && !loaded) {
    setForm({
      employee_percentage: String(data.employee_percentage ?? ""),
      employer_percentage: String(data.employer_percentage ?? ""),
      eligibility_limit: String(data.eligibility_limit ?? ""),
    });
    setLoaded(true);
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/settings/esic", {
        employee_percentage: Number(form.employee_percentage),
        employer_percentage: Number(form.employer_percentage),
        eligibility_limit: Number(form.eligibility_limit),
      });
      success("ESIC settings saved.");
      reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader title="ESIC" subtitle="Employee State Insurance configuration." />
      {loading ? (
        <TableSkeleton rows={3} cols={2} />
      ) : (
        <form onSubmit={save} className="p-5 grid sm:grid-cols-2 gap-4">
          <Field label="Employee Percentage (%)"><Input type="number" step="any" value={form.employee_percentage} onChange={(e) => set("employee_percentage", e.target.value)} /></Field>
          <Field label="Employer Percentage (%)"><Input type="number" step="any" value={form.employer_percentage} onChange={(e) => set("employer_percentage", e.target.value)} /></Field>
          <Field label="Eligibility Limit"><Input type="number" step="any" value={form.eligibility_limit} onChange={(e) => set("eligibility_limit", e.target.value)} /></Field>
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" loading={saving}>Save ESIC Settings</Button>
          </div>
        </form>
      )}
    </Card>
  );
}
