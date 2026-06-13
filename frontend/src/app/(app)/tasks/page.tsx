"use client";

import { useState } from "react";
import Link from "next/link";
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
import { ListChecks, Plus, Eye } from "lucide-react";
import { formatDate } from "@/lib/utils";

const STATUSES = ["todo", "in_progress", "in_review", "completed", "blocked"];

export default function TasksPage() {
  const { can } = useAuth();
  const { success, error } = useToast();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);

  const { data, loading, reload } = useFetch(
    async () => (await api.get(`/tasks?${status ? `filter[status]=${status}&` : ""}per_page=15&page=${page}`)).data,
    [status, page]
  );

  const tasks: Record<string, unknown>[] = (data?.data as Record<string, unknown>[]) ?? [];
  const meta = data?.meta as Record<string, number> | undefined;

  const changeStatus = async (id: number, value: string) => {
    try {
      await api.put(`/tasks/${id}`, { status: value });
      success("Task updated.");
      reload();
    } catch (err) {
      error(apiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Tasks"
        subtitle="Assign, track, and move work to done."
        action={can("tasks.create") ? <Button onClick={() => setOpen(true)}><Plus size={16} /> New Task</Button> : undefined}
      />

      <Card>
        <div className="p-4 border-b border-[var(--border)]">
          <div className="max-w-xs">
            <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}</option>)}
            </Select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton cols={8} />
        ) : tasks.length === 0 ? (
          <EmptyState icon={<ListChecks size={24} />} title="No tasks found" subtitle="Tasks you create or that match the filter appear here." action={can("tasks.create") ? <Button onClick={() => setOpen(true)}><Plus size={16} /> New Task</Button> : undefined} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-500 border-b border-[var(--border)]">
                  <th className="px-5 py-3 font-medium">Title</th>
                  <th className="px-5 py-3 font-medium">Project</th>
                  <th className="px-5 py-3 font-medium">Assignee</th>
                  <th className="px-5 py-3 font-medium">Priority</th>
                  <th className="px-5 py-3 font-medium">Due</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Move To</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {tasks.map((t) => {
                  const project = t.project as Record<string, unknown> | undefined;
                  const assignee = t.assignee as Record<string, unknown> | undefined;
                  return (
                    <tr key={t.id as number} className="hover:bg-ink-50/60">
                      <td className="px-5 py-3 font-medium text-ink-900">{t.title as string}</td>
                      <td className="px-5 py-3 text-ink-600">{(project?.name as string) ?? "—"}</td>
                      <td className="px-5 py-3 text-ink-600">{(assignee?.name as string) ?? (assignee?.full_name as string) ?? "—"}</td>
                      <td className="px-5 py-3"><StatusBadge value={t.priority as string} /></td>
                      <td className="px-5 py-3 text-ink-600">{formatDate(t.due_date as string)}</td>
                      <td className="px-5 py-3"><StatusBadge value={t.status as string} /></td>
                      <td className="px-5 py-3">
                        <Select value={t.status as string} onChange={(e) => changeStatus(t.id as number, e.target.value)} className="py-1.5 text-xs w-36">
                          {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}</option>)}
                        </Select>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link href={`/tasks/${t.id}`} className="btn-outline">
                          <Eye size={14} /> View
                        </Link>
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

      <TaskModal
        open={open}
        onClose={() => setOpen(false)}
        onSaved={() => { setOpen(false); reload(); success("Task created."); }}
        onError={error}
      />
    </div>
  );
}

function TaskModal({ open, onClose, onSaved, onError }: { open: boolean; onClose: () => void; onSaved: () => void; onError: (m: string) => void }) {
  const [form, setForm] = useState({ project_id: "", title: "", description: "", priority: "medium", due_date: "", estimated_hours: "" });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const { data: projectsData } = useFetch(async () => (await api.get("/projects")).data, []);
  const projects: Record<string, unknown>[] = (projectsData?.data as Record<string, unknown>[]) ?? [];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      await api.post("/tasks", {
        ...form,
        estimated_hours: form.estimated_hours ? Number(form.estimated_hours) : null,
      });
      onSaved();
      setForm({ project_id: "", title: "", description: "", priority: "medium", due_date: "", estimated_hours: "" });
    } catch (err) {
      setErrors(fieldErrors(err));
      onError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New Task">
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Field label="Project" error={errors.project_id?.[0]}>
            <Select value={form.project_id} onChange={(e) => set("project_id", e.target.value)} required>
              <option value="">Select project…</option>
              {projects.map((p) => <option key={p.id as number} value={p.id as number}>{p.name as string}</option>)}
            </Select>
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Title" error={errors.title?.[0]}><Input value={form.title} onChange={(e) => set("title", e.target.value)} required /></Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Description" error={errors.description?.[0]}><Textarea value={form.description} onChange={(e) => set("description", e.target.value)} /></Field>
        </div>
        <Field label="Priority" error={errors.priority?.[0]}>
          <Select value={form.priority} onChange={(e) => set("priority", e.target.value)}>
            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
          </Select>
        </Field>
        <Field label="Due Date" error={errors.due_date?.[0]}><Input type="date" value={form.due_date} onChange={(e) => set("due_date", e.target.value)} /></Field>
        <Field label="Estimated Hours" error={errors.estimated_hours?.[0]}><Input type="number" min="0" step="0.5" value={form.estimated_hours} onChange={(e) => set("estimated_hours", e.target.value)} /></Field>
        <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Create Task</Button>
        </div>
      </form>
    </Modal>
  );
}
