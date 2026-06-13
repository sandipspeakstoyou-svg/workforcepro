"use client";

import { useMemo, useState } from "react";
import { api, apiError, fieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, EmptyState, TableSkeleton } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Textarea, Select } from "@/components/ui/Field";
import { Pagination, PageMeta } from "@/components/ui/Pagination";
import { Clock, LogIn, LogOut, MapPin, UserPlus, Pencil } from "lucide-react";
import { formatDate, formatTime } from "@/lib/utils";

interface EmployeeOption {
  id: number;
  full_name: string;
  employee_code: string;
}

interface AttendanceRow {
  id: number;
  employee?: { id: number; name?: string; code?: string };
  date: string;
  check_in?: { at?: string | null; type?: string | null };
  check_out?: { at?: string | null };
  worked_hours?: number | null;
  status?: string | null;
  notes?: string | null;
}

/** "2026-06-13T09:30:00..." (or a Date) → "2026-06-13T09:30" for datetime-local inputs. */
function toDatetimeLocal(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** YYYY-MM-DD for a Date in local time. */
function toIsoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const STATUS_BAR: Record<string, string> = {
  present: "bg-emerald-500",
  half_day: "bg-amber-500",
  leave: "bg-brand-500",
  holiday: "bg-ink-200",
  weekend: "bg-ink-200",
  absent: "bg-rose-400",
};

export default function AttendancePage() {
  const { user, can } = useAuth();
  const { success, error } = useToast();
  const isEmployee = !!user?.employee_id;
  const isAdmin =
    ["company_admin", "hr_manager", "manager"].includes(user?.role ?? "") || can("attendance.view");
  const canManual = can("attendance.create");
  const [busy, setBusy] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [editRow, setEditRow] = useState<AttendanceRow | null>(null);

  // Admin filter state.
  const today = useMemo(() => new Date(), []);
  const [page, setPage] = useState(1);
  const [empFilter, setEmpFilter] = useState("");
  const [from, setFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    return toIsoDate(d);
  });
  const [to, setTo] = useState(() => toIsoDate(new Date()));

  const todayQ = useFetch(
    async () => (isEmployee ? (await api.get("/attendance/today")).data.data : null),
    [isEmployee]
  );

  const adminUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (empFilter) params.set("filter[employee_id]", empFilter);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    params.set("per_page", "100");
    params.set("page", String(page));
    return `/attendance?${params.toString()}`;
  }, [empFilter, from, to, page]);

  const listQ = useFetch(
    async () => (await api.get(isAdmin ? adminUrl : `/attendance/me?per_page=15&page=${page}`)).data,
    [isAdmin, adminUrl, page]
  );
  const meta = listQ.data?.meta as PageMeta | undefined;

  // Employees for the filter (admin only).
  const empQ = useFetch(
    async () => (isAdmin ? (await api.get("/employees?per_page=100")).data : null),
    [isAdmin]
  );
  const employees: EmployeeOption[] = empQ.data?.data ?? [];

  const punch = async (kind: "check-in" | "check-out") => {
    setBusy(true);
    try {
      const pos = await new Promise<GeolocationPosition | null>((res) =>
        navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => res(p), () => res(null)) : res(null)
      );
      await api.post(`/attendance/${kind}`, {
        latitude: pos?.coords.latitude ?? null,
        longitude: pos?.coords.longitude ?? null,
      });
      success(kind === "check-in" ? "Checked in!" : "Checked out!");
      todayQ.reload();
      listQ.reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const att = todayQ.data?.attendance;
  const rows: AttendanceRow[] = (listQ.data?.data as AttendanceRow[]) ?? [];

  const openAdd = () => {
    setEditRow(null);
    setManualOpen(true);
  };
  const openEdit = (row: AttendanceRow) => {
    setEditRow(row);
    setManualOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Attendance"
        subtitle={isAdmin ? "Team attendance overview." : "Your attendance and punches."}
        action={canManual ? <Button onClick={openAdd}><UserPlus size={16} /> Add Manual Attendance</Button> : undefined}
      />

      {isEmployee && (
        <Card className="p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="size-12 rounded-2xl bg-brand-50 text-brand-600 grid place-items-center"><Clock size={24} /></div>
            <div>
              <p className="text-sm text-ink-500">Today · {formatDate(new Date().toISOString())}</p>
              <p className="font-semibold text-ink-900">
                {att?.check_in?.at ? `In ${formatTime(att.check_in.at)}` : "Not checked in"}
                {att?.check_out?.at ? ` · Out ${formatTime(att.check_out.at)}` : ""}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => punch("check-in")} loading={busy} disabled={!!att?.check_in?.at}><LogIn size={16} /> Check In</Button>
            <Button variant="outline" onClick={() => punch("check-out")} loading={busy} disabled={!att?.check_in?.at || !!att?.check_out?.at}><LogOut size={16} /> Check Out</Button>
          </div>
        </Card>
      )}

      {isAdmin && (
        <>
          <Card className="p-5 mb-6">
            <div className="grid sm:grid-cols-3 gap-4">
              <Field label="Employee">
                <Select value={empFilter} onChange={(e) => { setEmpFilter(e.target.value); setPage(1); }}>
                  <option value="">{empQ.loading ? "Loading…" : "All employees"}</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name} · {emp.employee_code}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="From">
                <Input type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
              </Field>
              <Field label="To">
                <Input type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
              </Field>
            </div>
          </Card>

          {empFilter && <AttendanceGraph rows={rows} from={from} to={to} loading={listQ.loading} />}
        </>
      )}

      <Card>
        {listQ.loading ? (
          <TableSkeleton cols={isAdmin ? 8 : 6} />
        ) : rows.length === 0 ? (
          <EmptyState icon={<Clock size={24} />} title="No attendance records" subtitle="Records appear here once you start checking in." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-500 border-b border-[var(--border)]">
                  <th className="px-5 py-3 font-medium">Date</th>
                  {isAdmin && <th className="px-5 py-3 font-medium">Employee</th>}
                  <th className="px-5 py-3 font-medium">In</th>
                  <th className="px-5 py-3 font-medium">Out</th>
                  <th className="px-5 py-3 font-medium">Hours</th>
                  <th className="px-5 py-3 font-medium">Location</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  {isAdmin && canManual && <th className="px-5 py-3 font-medium text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {rows.map((a) => {
                  const ci = a.check_in;
                  const co = a.check_out;
                  return (
                    <tr key={a.id} className="hover:bg-ink-50/60">
                      <td className="px-5 py-3 font-medium text-ink-800">{formatDate(a.date)}</td>
                      {isAdmin && <td className="px-5 py-3 text-ink-700">{a.employee?.name ?? "—"}</td>}
                      <td className="px-5 py-3 text-ink-600">{formatTime(ci?.at)}</td>
                      <td className="px-5 py-3 text-ink-600">{formatTime(co?.at)}</td>
                      <td className="px-5 py-3 text-ink-600">{a.worked_hours ?? 0}h</td>
                      <td className="px-5 py-3">
                        <span className="inline-flex items-center gap-1 text-ink-600">
                          <MapPin size={13} className="text-ink-400" /><StatusBadge value={ci?.type ?? undefined} />
                        </span>
                      </td>
                      <td className="px-5 py-3"><StatusBadge value={a.status ?? undefined} /></td>
                      {isAdmin && canManual && (
                        <td className="px-5 py-3 text-right">
                          <Button variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => openEdit(a)}>
                            <Pencil size={13} /> Edit
                          </Button>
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

      {canManual && (
        <ManualAttendanceModal
          key={editRow ? `edit-${editRow.id}` : "add"}
          open={manualOpen}
          editRow={editRow}
          onClose={() => setManualOpen(false)}
          onSaved={() => {
            setManualOpen(false);
            todayQ.reload();
            listQ.reload();
            success("Manual attendance saved");
          }}
          onError={error}
        />
      )}
    </div>
  );
}

function AttendanceGraph({
  rows,
  from,
  to,
  loading,
}: {
  rows: AttendanceRow[];
  from: string;
  to: string;
  loading: boolean;
}) {
  const { days, presentDays, absentDays, avgHours } = useMemo(() => {
    const byDate = new Map<string, AttendanceRow>();
    for (const r of rows) byDate.set(r.date, r);

    const start = new Date(`${from}T00:00:00`);
    const end = new Date(`${to}T00:00:00`);
    const result: { date: string; status: string; hours: number }[] = [];
    if (!isNaN(start.getTime()) && !isNaN(end.getTime()) && start <= end) {
      const cur = new Date(start);
      // Cap visual at ~31 days from the end of the range.
      while (cur <= end) {
        const iso = toIsoDate(cur);
        const rec = byDate.get(iso);
        result.push({
          date: iso,
          status: rec?.status ?? "absent",
          hours: Number(rec?.worked_hours ?? 0),
        });
        cur.setDate(cur.getDate() + 1);
      }
    }
    const capped = result.slice(-31);

    let present = 0;
    let absent = 0;
    let hoursSum = 0;
    let hoursCount = 0;
    for (const d of capped) {
      if (d.status === "present" || d.status === "half_day") present += 1;
      if (d.status === "absent") absent += 1;
      if (d.hours > 0) {
        hoursSum += d.hours;
        hoursCount += 1;
      }
    }
    return {
      days: capped,
      presentDays: present,
      absentDays: absent,
      avgHours: hoursCount ? (hoursSum / hoursCount).toFixed(1) : "0.0",
    };
  }, [rows, from, to]);

  return (
    <Card className="p-5 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <h3 className="font-semibold text-ink-900">30-Day Attendance</h3>
        <div className="flex gap-6">
          <div>
            <p className="text-xs text-ink-500">Present</p>
            <p className="text-lg font-bold text-emerald-600">{presentDays}</p>
          </div>
          <div>
            <p className="text-xs text-ink-500">Absent</p>
            <p className="text-lg font-bold text-rose-500">{absentDays}</p>
          </div>
          <div>
            <p className="text-xs text-ink-500">Avg hours</p>
            <p className="text-lg font-bold text-ink-900">{avgHours}h</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="shimmer h-16 rounded-lg" />
      ) : days.length === 0 ? (
        <p className="text-sm text-ink-500">No days in the selected range.</p>
      ) : (
        <div className="flex items-end gap-1 overflow-x-auto pb-1">
          {days.map((d) => (
            <div
              key={d.date}
              title={`${d.date} — ${d.status.replace(/_/g, " ")} (${d.hours}h)`}
              className={`h-12 flex-1 min-w-[8px] rounded-md ${STATUS_BAR[d.status] ?? "bg-ink-300"}`}
            />
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-4 mt-4 text-xs text-ink-600">
        <Legend className="bg-emerald-500" label="Present" />
        <Legend className="bg-amber-500" label="Half day" />
        <Legend className="bg-brand-500" label="Leave" />
        <Legend className="bg-rose-400" label="Absent" />
      </div>
    </Card>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`size-3 rounded ${className}`} />
      {label}
    </span>
  );
}

function ManualAttendanceModal({
  open,
  editRow,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  editRow?: AttendanceRow | null;
  onClose: () => void;
  onSaved: () => void;
  onError: (m: string) => void;
}) {
  const empQ = useFetch(
    async () => (open ? (await api.get("/employees?per_page=100")).data : null),
    [open]
  );
  const employees: EmployeeOption[] = empQ.data?.data ?? [];

  const [form, setForm] = useState(() => ({
    employee_id: editRow?.employee?.id ? String(editRow.employee.id) : "",
    date: editRow?.date ?? "",
    check_in_at: toDatetimeLocal(editRow?.check_in?.at),
    check_out_at: toDatetimeLocal(editRow?.check_out?.at),
    status: editRow?.status ?? "present",
    notes: editRow?.notes ?? "",
  }));
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const isEdit = !!editRow;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    const payload: Record<string, unknown> = {
      employee_id: Number(form.employee_id),
      date: form.date,
      status: form.status,
      check_in_at: form.check_in_at || null,
      check_out_at: form.check_out_at || null,
      notes: form.notes || null,
    };
    try {
      await api.post("/attendance/manual", payload);
      onSaved();
      if (!isEdit) {
        setForm({ employee_id: "", date: "", check_in_at: "", check_out_at: "", status: "present", notes: "" });
      }
    } catch (err) {
      setErrors(fieldErrors(err));
      onError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Edit Attendance" : "Add Manual Attendance"}>
      <p className="mb-4 text-sm text-ink-500">
        {isEdit
          ? "Update this attendance record. Saving overwrites the day's punches."
          : "For employees who came to office but forgot to check in."}
      </p>
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Field label="Employee" error={errors.employee_id?.[0]}>
            <Select value={form.employee_id} onChange={(e) => set("employee_id", e.target.value)} required disabled={isEdit}>
              <option value="">{empQ.loading ? "Loading…" : "Select employee…"}</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name} · {emp.employee_code}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Date" error={errors.date?.[0]}>
          <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} required readOnly={isEdit} />
        </Field>
        <Field label="Status" error={errors.status?.[0]}>
          <Select value={form.status} onChange={(e) => set("status", e.target.value)}>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="half_day">Half Day</option>
            <option value="leave">Leave</option>
            <option value="holiday">Holiday</option>
            <option value="weekend">Weekend</option>
          </Select>
        </Field>
        <Field label="Check In" error={errors.check_in_at?.[0]}>
          <Input type="datetime-local" value={form.check_in_at} onChange={(e) => set("check_in_at", e.target.value)} />
        </Field>
        <Field label="Check Out" error={errors.check_out_at?.[0]}>
          <Input type="datetime-local" value={form.check_out_at} onChange={(e) => set("check_out_at", e.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Notes" error={errors.notes?.[0]}>
            <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>
        </div>
        <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>{isEdit ? "Save Changes" : "Save Attendance"}</Button>
        </div>
      </form>
    </Modal>
  );
}
