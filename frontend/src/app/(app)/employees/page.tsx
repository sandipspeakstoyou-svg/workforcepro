"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, apiError, fieldErrors, API_URL, getToken } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, Avatar, EmptyState, TableSkeleton } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Select } from "@/components/ui/Field";
import { Users, Plus, Search, Eye, Pencil, Camera } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface Employee {
  id: number; employee_code: string; full_name: string; first_name?: string; last_name?: string | null;
  email: string | null; mobile: string | null; gender?: string | null; employment_type?: string;
  exit_date?: string | null; photo?: string | null; department?: { name: string }; designation?: { name: string }; status: string;
}

export default function EmployeesPage() {
  const { success, error } = useToast();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [designationId, setDesignationId] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);

  const { data, loading, reload } = useFetch(
    async () => {
      const params = new URLSearchParams({ page: String(page), per_page: "10" });
      if (search) params.set("search", search);
      if (status) params.set("filter[status]", status);
      if (departmentId) params.set("filter[department_id]", departmentId);
      if (designationId) params.set("filter[designation_id]", designationId);
      return (await api.get(`/employees?${params.toString()}`)).data;
    },
    [search, status, departmentId, designationId, page]
  );

  const deptsQ = useFetch(async () => (await api.get("/departments?per_page=100")).data, []);
  const designationsQ = useFetch(async () => (await api.get("/designations?per_page=100")).data, []);
  const departments: { id: number; name: string }[] = deptsQ.data?.data ?? [];
  const designations: { id: number; name: string }[] = designationsQ.data?.data ?? [];

  const employees: Employee[] = data?.data ?? [];
  const meta = data?.meta;

  return (
    <div>
      <PageHeader
        title="Employees"
        subtitle="Manage your team members and their profiles."
        action={<Button onClick={() => setOpen(true)}><Plus size={16} /> Add Employee</Button>}
      />

      <Card>
        <div className="p-4 border-b border-[var(--border)] flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search employees…" className="pl-10" />
          </div>
          <div className="w-44">
            <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All status</option>
              <option value="active">Active</option>
              <option value="on_notice">On Notice</option>
              <option value="resigned">Resigned</option>
              <option value="terminated">Terminated</option>
              <option value="inactive">Inactive</option>
            </Select>
          </div>
          <div className="w-44">
            <Select value={departmentId} onChange={(e) => { setDepartmentId(e.target.value); setPage(1); }}>
              <option value="">All departments</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </div>
          <div className="w-44">
            <Select value={designationId} onChange={(e) => { setDesignationId(e.target.value); setPage(1); }}>
              <option value="">All designations</option>
              {designations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton cols={5} />
        ) : employees.length === 0 ? (
          <EmptyState icon={<Users size={24} />} title="No employees yet" subtitle="Add your first team member to get started." action={<Button onClick={() => setOpen(true)}><Plus size={16} /> Add Employee</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-500 border-b border-[var(--border)]">
                  <th className="px-5 py-3 font-medium">Employee</th>
                  <th className="px-5 py-3 font-medium">Code</th>
                  <th className="px-5 py-3 font-medium">Department</th>
                  <th className="px-5 py-3 font-medium">Contact</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {employees.map((e) => (
                  <tr key={e.id} className="hover:bg-ink-50/60">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={e.full_name} size={36} />
                        <div>
                          <p className="font-medium text-ink-900">{e.full_name}</p>
                          <p className="text-xs text-ink-500">{e.designation?.name ?? "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono text-ink-600">{e.employee_code}</td>
                    <td className="px-5 py-3 text-ink-600">{e.department?.name ?? "—"}</td>
                    <td className="px-5 py-3 text-ink-600">{e.email ?? e.mobile ?? "—"}</td>
                    <td className="px-5 py-3"><StatusBadge value={e.status} /></td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Link href={`/employees/${e.id}`} className="btn-outline !px-3 !py-1.5 inline-flex"><Eye size={15} /> View</Link>
                        <Button variant="ghost" className="!px-3 !py-1.5" onClick={() => setEditing(e)}><Pencil size={15} /> Edit</Button>
                      </div>
                    </td>
                  </tr>
                ))}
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

      <EmployeeModal
        key={editing ? `edit-${editing.id}` : "add"}
        open={open || !!editing}
        editing={editing}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSaved={(msg) => { setOpen(false); setEditing(null); reload(); success(msg); }}
        onError={error}
      />
    </div>
  );
}

function EmployeeModal({ open, editing, onClose, onSaved, onError }: { open: boolean; editing: Employee | null; onClose: () => void; onSaved: (msg: string) => void; onError: (m: string) => void }) {
  const isEdit = !!editing;
  const [form, setForm] = useState({
    employee_code: editing?.employee_code ?? "",
    first_name: editing?.first_name ?? "",
    last_name: editing?.last_name ?? "",
    email: editing?.email ?? "",
    mobile: editing?.mobile ?? "",
    gender: editing?.gender ?? "",
    employment_type: editing?.employment_type ?? "full_time",
    status: editing?.status ?? "active",
    exit_date: editing?.exit_date ?? "",
    create_login: !isEdit,
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(
    editing?.photo ? `${API_URL.replace("/api/v1", "")}/storage/${editing.photo}` : null
  );
  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  const onPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setPhoto(f);
    if (f) setPhotoPreview(URL.createObjectURL(f));
  };

  const uploadPhoto = async (employeeId: number) => {
    if (!photo) return;
    const fd = new FormData();
    fd.append("photo", photo);
    await fetch(`${API_URL}/employees/${employeeId}/photo`, {
      method: "POST",
      headers: { Authorization: `Bearer ${getToken()}` },
      body: fd,
    });
  };

  // Prefill the auto-generated employee code (e.g. ACM-001) in create mode.
  useEffect(() => {
    if (isEdit) return;
    let active = true;
    api.get("/employees/next-code")
      .then((r) => { if (active) setForm((f) => (f.employee_code ? f : { ...f, employee_code: r.data.data.employee_code })); })
      .catch(() => {});
    return () => { active = false; };
  }, [isEdit]);

  const exiting = ["resigned", "terminated", "on_notice", "inactive"].includes(form.status as string);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      const payload: Record<string, unknown> = { ...form };
      if (!form.exit_date) delete payload.exit_date;
      if (isEdit) {
        delete payload.create_login;
        await api.put(`/employees/${editing!.id}`, payload);
        await uploadPhoto(editing!.id);
        onSaved("Employee updated.");
      } else {
        const { data } = await api.post("/employees", payload);
        const newId = data.data?.employee?.id ?? data.data?.id;
        if (newId) await uploadPhoto(newId);
        onSaved("Employee added.");
      }
    } catch (err) {
      setErrors(fieldErrors(err));
      onError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Edit Employee" : "Add Employee"}>
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2 flex items-center gap-4">
          <div className="size-16 rounded-2xl bg-ink-100 grid place-items-center overflow-hidden shrink-0 ring-1 ring-[var(--border)]">
            {photoPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoPreview} alt="photo" className="size-full object-cover" />
            ) : (
              <Camera size={22} className="text-ink-400" />
            )}
          </div>
          <label className="btn-outline cursor-pointer">
            {photo || photoPreview ? "Change Photo" : "Upload Photo"}
            <input type="file" accept="image/*" className="hidden" onChange={onPhoto} />
          </label>
        </div>
        <Field label="Employee Code" error={errors.employee_code?.[0]} hint={isEdit ? undefined : "Auto-generated — you can edit it."}><Input value={form.employee_code} onChange={(e) => set("employee_code", e.target.value)} placeholder="ACM-001" /></Field>
        <Field label="Gender" error={errors.gender?.[0]}>
          <Select value={form.gender} onChange={(e) => set("gender", e.target.value)}>
            <option value="">Select…</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
          </Select>
        </Field>
        <Field label="First Name" error={errors.first_name?.[0]}><Input value={form.first_name} onChange={(e) => set("first_name", e.target.value)} required /></Field>
        <Field label="Last Name" error={errors.last_name?.[0]}><Input value={form.last_name} onChange={(e) => set("last_name", e.target.value)} /></Field>
        <Field label="Email" error={errors.email?.[0]}><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} /></Field>
        <Field label="Mobile" error={errors.mobile?.[0]}><Input value={form.mobile} onChange={(e) => set("mobile", e.target.value)} /></Field>
        <Field label="Employment Type">
          <Select value={form.employment_type} onChange={(e) => set("employment_type", e.target.value)}>
            <option value="full_time">Full Time</option><option value="part_time">Part Time</option><option value="contract">Contract</option><option value="intern">Intern</option>
          </Select>
        </Field>

        {isEdit ? (
          <>
            <Field label="Status (offboarding)" error={errors.status?.[0]} hint="Mark resigned/terminated instead of deleting — keeps payroll & records.">
              <Select value={form.status} onChange={(e) => set("status", e.target.value)}>
                <option value="active">Active</option>
                <option value="on_notice">On Notice Period</option>
                <option value="resigned">Resigned</option>
                <option value="terminated">Terminated</option>
                <option value="inactive">Inactive</option>
              </Select>
            </Field>
            {exiting && (
              <Field label="Exit / Last Working Date" error={errors.exit_date?.[0]}>
                <Input type="date" value={form.exit_date} onChange={(e) => set("exit_date", e.target.value)} />
              </Field>
            )}
          </>
        ) : (
          <label className="flex items-center gap-2 text-sm text-ink-600 mt-7">
            <input type="checkbox" checked={form.create_login} onChange={(e) => set("create_login", e.target.checked)} className="rounded" /> Create portal login
          </label>
        )}

        <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>{isEdit ? "Save Changes" : "Save Employee"}</Button>
        </div>
      </form>
    </Modal>
  );
}
