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
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Select } from "@/components/ui/Field";
import { CalendarDays, Plus, Pencil, Trash2, Lock } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface Holiday {
  id: number;
  date: string;
  name: string;
  type: "public" | "optional";
  is_active: boolean;
}

type HolidayForm = { date: string; name: string; type: string };
const emptyForm: HolidayForm = { date: "", name: "", type: "public" };

export default function HolidaysPage() {
  const { user } = useAuth();
  const { success, error } = useToast();
  const canManage = ["company_admin", "hr_manager"].includes(user?.role ?? "");

  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState<string>(String(thisYear));
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Holiday | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const holidaysQ = useFetch(
    async () => (canManage ? (await api.get(`/holidays${year === "all" ? "" : `?year=${year}`}`)).data : null),
    [year, canManage]
  );
  const holidays: Holiday[] = holidaysQ.data?.data ?? holidaysQ.data ?? [];

  if (!canManage) {
    return (
      <div>
        <PageHeader title="Holidays" subtitle="Company holiday calendar." />
        <Card>
          <EmptyState
            icon={<Lock size={24} />}
            title="Restricted"
            subtitle="Only HR and administrators can manage the holiday calendar."
          />
        </Card>
      </div>
    );
  }

  const openCreate = () => {
    setEditing(null);
    setOpen(true);
  };
  const openEdit = (h: Holiday) => {
    setEditing(h);
    setOpen(true);
  };

  const remove = async (id: number) => {
    setDeletingId(id);
    try {
      await api.delete(`/holidays/${id}`);
      success("Holiday deleted.");
      holidaysQ.reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Holidays"
        subtitle="Manage your company's holiday calendar."
        action={
          <div className="flex items-center gap-2">
            <Select value={year} onChange={(e) => setYear(e.target.value)} className="w-32">
              <option value="all">All years</option>
              {[thisYear + 1, thisYear, thisYear - 1, thisYear - 2].map((y) => (
                <option key={y} value={String(y)}>{y}</option>
              ))}
            </Select>
            <Button onClick={openCreate}><Plus size={16} /> Add Holiday</Button>
          </div>
        }
      />

      <p className="mb-4 text-sm text-ink-500">
        Employees who work on a public holiday or Sunday automatically receive a compensatory off.
      </p>

      <Card>
        <CardHeader title={`Holidays · ${year === "all" ? "All years" : year}`} subtitle={`${holidays.length} day(s) configured`} />
        {holidaysQ.loading ? (
          <TableSkeleton cols={4} />
        ) : holidays.length === 0 ? (
          <EmptyState
            icon={<CalendarDays size={24} />}
            title="No holidays yet"
            subtitle={`Add holidays${year === "all" ? "" : ` for ${year}`} to build the calendar.`}
            action={<Button onClick={openCreate}><Plus size={16} /> Add Holiday</Button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-500 border-b border-[var(--border)]">
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Type</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {holidays.map((h) => (
                  <tr key={h.id} className="hover:bg-ink-50/60">
                    <td className="px-5 py-3 font-medium text-ink-800">{formatDate(h.date)}</td>
                    <td className="px-5 py-3 text-ink-700">{h.name}</td>
                    <td className="px-5 py-3"><StatusBadge value={h.type} /></td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(h)}
                          className="text-ink-400 hover:text-brand-600 rounded-lg p-1.5 hover:bg-ink-100"
                          aria-label="Edit holiday"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => remove(h.id)}
                          disabled={deletingId === h.id}
                          className="text-ink-400 hover:text-rose-600 rounded-lg p-1.5 hover:bg-ink-100 disabled:opacity-50"
                          aria-label="Delete holiday"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <HolidayModal
        key={editing?.id ?? "new"}
        open={open}
        holiday={editing}
        onClose={() => setOpen(false)}
        onSaved={() => {
          setOpen(false);
          holidaysQ.reload();
          success(editing ? "Holiday updated." : "Holiday added.");
        }}
        onError={error}
      />
    </div>
  );
}

function HolidayModal({
  open,
  holiday,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  holiday: Holiday | null;
  onClose: () => void;
  onSaved: () => void;
  onError: (m: string) => void;
}) {
  const [form, setForm] = useState<HolidayForm>(
    holiday ? { date: holiday.date?.slice(0, 10) ?? "", name: holiday.name, type: holiday.type } : emptyForm
  );
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const set = (k: keyof HolidayForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      if (holiday) await api.put(`/holidays/${holiday.id}`, form);
      else await api.post("/holidays", form);
      onSaved();
    } catch (err) {
      setErrors(fieldErrors(err));
      onError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={holiday ? "Edit Holiday" : "Add Holiday"} size="sm">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Date" error={errors.date?.[0]}>
          <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} required />
        </Field>
        <Field label="Name" error={errors.name?.[0]}>
          <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Independence Day" required />
        </Field>
        <Field label="Type" error={errors.type?.[0]}>
          <Select value={form.type} onChange={(e) => set("type", e.target.value)}>
            <option value="public">Public</option>
            <option value="optional">Optional</option>
          </Select>
        </Field>
        <div className="flex justify-end gap-2 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>{holiday ? "Save Changes" : "Add Holiday"}</Button>
        </div>
      </form>
    </Modal>
  );
}
