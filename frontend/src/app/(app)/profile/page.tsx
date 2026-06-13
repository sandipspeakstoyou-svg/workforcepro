"use client";

import { useState } from "react";
import { api, apiError, fieldErrors, API_URL, getToken } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, Avatar, TableSkeleton } from "@/components/ui/Misc";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Field, Input, Textarea, Select } from "@/components/ui/Field";
import { Upload, Save, ShieldCheck } from "lucide-react";
import { formatDate, titleCase } from "@/lib/utils";

interface EmergencyContact {
  name?: string | null;
  mobile?: string | null;
  relation?: string | null;
}
interface BankDetails {
  bank_name?: string | null;
  account_number?: string | null;
  ifsc?: string | null;
}
interface Employee {
  id: number;
  full_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  employee_code?: string | null;
  email?: string | null;
  mobile?: string | null;
  gender?: string | null;
  dob?: string | null;
  blood_group?: string | null;
  address?: string | null;
  department?: { name?: string | null } | null;
  designation?: { name?: string | null } | null;
  branch?: { name?: string | null } | null;
  joining_date?: string | null;
  employment_type?: string | null;
  status?: string | null;
  emergency_contact?: EmergencyContact | null;
  bank?: BankDetails | null;
  pan_number?: string | null;
  aadhaar_number?: string | null;
  photo?: string | null;
}
interface ProfileUser {
  id: number;
  name?: string | null;
  email?: string | null;
  mobile?: string | null;
  role?: string | null;
}
interface ProfileResponse {
  user: ProfileUser;
  employee: Employee | null;
}

const STORAGE_BASE = API_URL.replace("/api/v1", "");

const emptyForm = {
  first_name: "",
  last_name: "",
  mobile: "",
  gender: "",
  dob: "",
  blood_group: "",
  address: "",
  emergency_contact_name: "",
  emergency_contact_mobile: "",
  emergency_contact_relation: "",
  bank_name: "",
  bank_account_number: "",
  bank_ifsc: "",
  pan_number: "",
  aadhaar_number: "",
};

type FormState = typeof emptyForm;

export default function ProfilePage() {
  const { user, refresh } = useAuth();
  const { success, error } = useToast();

  const { data, loading, reload } = useFetch<ProfileResponse>(
    async () => (await api.get("/profile")).data.data as ProfileResponse,
    []
  );

  const [form, setForm] = useState<FormState>(emptyForm);
  const [loaded, setLoaded] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const set = (k: keyof FormState, v: string) => setForm((f) => ({ ...f, [k]: v }));

  if (data && !loaded) {
    const e = data.employee;
    const u = data.user;
    setForm({
      first_name: String(e?.first_name ?? ""),
      last_name: String(e?.last_name ?? ""),
      mobile: String(e?.mobile ?? u?.mobile ?? ""),
      gender: String(e?.gender ?? ""),
      dob: e?.dob ? String(e.dob).slice(0, 10) : "",
      blood_group: String(e?.blood_group ?? ""),
      address: String(e?.address ?? ""),
      emergency_contact_name: String(e?.emergency_contact?.name ?? ""),
      emergency_contact_mobile: String(e?.emergency_contact?.mobile ?? ""),
      emergency_contact_relation: String(e?.emergency_contact?.relation ?? ""),
      bank_name: String(e?.bank?.bank_name ?? ""),
      bank_account_number: String(e?.bank?.account_number ?? ""),
      bank_ifsc: String(e?.bank?.ifsc ?? ""),
      pan_number: String(e?.pan_number ?? ""),
      aadhaar_number: String(e?.aadhaar_number ?? ""),
    });
    if (e?.photo) setPhoto(String(e.photo));
    setLoaded(true);
  }

  const employee = data?.employee ?? null;
  const profileUser = data?.user ?? null;
  const hasEmployee = Boolean(employee);

  const displayName =
    [form.first_name, form.last_name].filter(Boolean).join(" ").trim() ||
    employee?.full_name ||
    profileUser?.name ||
    user?.name ||
    "—";
  const role = profileUser?.role ?? user?.role ?? "";
  const companyName = user?.company?.name ?? "";
  const photoUrl = photo ? `${STORAGE_BASE}/storage/${photo}` : null;

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const name = [form.first_name, form.last_name].filter(Boolean).join(" ").trim();
      await api.put("/profile", { ...form, name });
      success("Profile updated.");
      setLoaded(false);
      reload();
      refresh();
    } catch (err) {
      setErrors(fieldErrors(err));
      error(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  const uploadPhoto = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("photo", file);
      const res = await fetch(`${API_URL}/profile/photo`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: fd,
      });
      const json = (await res.json()) as Record<string, unknown>;
      if (!res.ok) throw new Error(String(json?.message ?? "Upload failed"));
      const payload = (json?.data as Record<string, unknown>) ?? json;
      const newPhoto = payload?.photo;
      if (newPhoto) setPhoto(String(newPhoto));
      success("Photo updated.");
      refresh();
    } catch (err) {
      error(apiError(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <PageHeader title="My Profile" subtitle="View and update your personal details." />

      {loading ? (
        <Card>
          <TableSkeleton rows={5} cols={2} />
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Header card */}
          <Card>
            <div className="flex flex-wrap items-center gap-5 p-5">
              <div className="relative">
                <Avatar name={displayName} src={photoUrl} size={88} />
                <label className="absolute -bottom-1 -right-1 cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadPhoto(file);
                      e.target.value = "";
                    }}
                  />
                  <span className="grid size-8 place-items-center rounded-full border border-[var(--border)] bg-white text-ink-600 shadow-sm hover:bg-ink-50">
                    <Upload size={14} />
                  </span>
                </label>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-ink-900">{displayName}</h2>
                  {role && <StatusBadge value={role} />}
                </div>
                <p className="mt-1 text-sm text-ink-500">
                  {companyName || "—"}
                  {employee?.employee_code ? (
                    <>
                      {" · "}
                      <span className="font-mono text-ink-600">{employee.employee_code}</span>
                    </>
                  ) : null}
                </p>
                {uploading && <p className="mt-1 text-xs text-brand-600">Uploading photo…</p>}
              </div>
            </div>
          </Card>

          <form onSubmit={save} className="space-y-6">
            {/* Personal details */}
            <Card>
              <CardHeader title="Personal Details" subtitle="Keep your basic information up to date." />
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <Field label="First Name" error={errors.first_name?.[0]}>
                  <Input value={form.first_name} onChange={(e) => set("first_name", e.target.value)} />
                </Field>
                <Field label="Last Name" error={errors.last_name?.[0]}>
                  <Input value={form.last_name} onChange={(e) => set("last_name", e.target.value)} />
                </Field>
                <Field label="Email" hint="Contact your administrator to change your email.">
                  <Input value={profileUser?.email ?? user?.email ?? ""} disabled />
                </Field>
                <Field label="Mobile" error={errors.mobile?.[0]}>
                  <Input value={form.mobile} onChange={(e) => set("mobile", e.target.value)} />
                </Field>
                {hasEmployee && (
                  <>
                    <Field label="Gender" error={errors.gender?.[0]}>
                      <Select value={form.gender} onChange={(e) => set("gender", e.target.value)}>
                        <option value="">Select…</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </Select>
                    </Field>
                    <Field label="Date of Birth" error={errors.dob?.[0]}>
                      <Input type="date" value={form.dob} onChange={(e) => set("dob", e.target.value)} />
                    </Field>
                    <Field label="Blood Group" error={errors.blood_group?.[0]}>
                      <Select value={form.blood_group} onChange={(e) => set("blood_group", e.target.value)}>
                        <option value="">Select…</option>
                        {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <div className="sm:col-span-2">
                      <Field label="Address" error={errors.address?.[0]}>
                        <Textarea value={form.address} onChange={(e) => set("address", e.target.value)} />
                      </Field>
                    </div>
                  </>
                )}
              </div>
            </Card>

            {hasEmployee && (
              <>
                {/* Emergency contact */}
                <Card>
                  <CardHeader title="Emergency Contact" subtitle="Who to reach in case of an emergency." />
                  <div className="grid gap-4 p-5 sm:grid-cols-3">
                    <Field label="Contact Name" error={errors.emergency_contact_name?.[0]}>
                      <Input
                        value={form.emergency_contact_name}
                        onChange={(e) => set("emergency_contact_name", e.target.value)}
                      />
                    </Field>
                    <Field label="Contact Mobile" error={errors.emergency_contact_mobile?.[0]}>
                      <Input
                        value={form.emergency_contact_mobile}
                        onChange={(e) => set("emergency_contact_mobile", e.target.value)}
                      />
                    </Field>
                    <Field label="Relation" error={errors.emergency_contact_relation?.[0]}>
                      <Input
                        value={form.emergency_contact_relation}
                        onChange={(e) => set("emergency_contact_relation", e.target.value)}
                        placeholder="e.g. Spouse, Parent"
                      />
                    </Field>
                  </div>
                </Card>

                {/* Bank & IDs */}
                <Card>
                  <CardHeader title="Bank & IDs" subtitle="Used for payroll and statutory records." />
                  <div className="grid gap-4 p-5 sm:grid-cols-2">
                    <Field label="Bank Name" error={errors.bank_name?.[0]}>
                      <Input value={form.bank_name} onChange={(e) => set("bank_name", e.target.value)} />
                    </Field>
                    <Field label="Account Number" error={errors.bank_account_number?.[0]}>
                      <Input
                        value={form.bank_account_number}
                        onChange={(e) => set("bank_account_number", e.target.value)}
                      />
                    </Field>
                    <Field label="IFSC" error={errors.bank_ifsc?.[0]}>
                      <Input value={form.bank_ifsc} onChange={(e) => set("bank_ifsc", e.target.value)} />
                    </Field>
                    <Field label="PAN Number" error={errors.pan_number?.[0]}>
                      <Input value={form.pan_number} onChange={(e) => set("pan_number", e.target.value)} />
                    </Field>
                    <Field label="Aadhaar Number" error={errors.aadhaar_number?.[0]}>
                      <Input
                        value={form.aadhaar_number}
                        onChange={(e) => set("aadhaar_number", e.target.value)}
                      />
                    </Field>
                  </div>
                </Card>
              </>
            )}

            <div className="flex justify-end">
              <Button type="submit" loading={saving}>
                <Save size={14} /> Save Changes
              </Button>
            </div>
          </form>

          {/* Read-only HR-controlled info */}
          {hasEmployee && employee && (
            <Card>
              <CardHeader
                title="Employment Information"
                subtitle="Managed by HR. Contact your administrator to request changes."
              />
              <div className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
                <ReadOnly label="Employee Code" value={employee.employee_code} mono />
                <ReadOnly label="Department" value={employee.department?.name} />
                <ReadOnly label="Designation" value={employee.designation?.name} />
                <ReadOnly label="Branch" value={employee.branch?.name} />
                <ReadOnly label="Joining Date" value={formatDate(employee.joining_date)} />
                <ReadOnly label="Employment Type" value={titleCase(employee.employment_type)} />
                <div>
                  <p className="text-xs font-medium text-ink-400">Status</p>
                  <div className="mt-1">
                    <StatusBadge value={employee.status ?? undefined} />
                  </div>
                </div>
              </div>
            </Card>
          )}

          {!hasEmployee && (
            <Card>
              <div className="flex items-start gap-3 p-5 text-sm text-ink-600">
                <ShieldCheck className="mt-0.5 shrink-0 text-brand-500" size={18} />
                <p>
                  You don&apos;t have an employee record linked to your account, so only your name and mobile can be
                  edited here. Contact your administrator to set up your full profile.
                </p>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

function ReadOnly({ label, value, mono }: { label: string; value?: string | null; mono?: boolean }) {
  return (
    <div>
      <p className="text-xs font-medium text-ink-400">{label}</p>
      <p className={mono ? "mt-1 font-mono text-ink-800" : "mt-1 text-ink-800"}>{value || "—"}</p>
    </div>
  );
}
