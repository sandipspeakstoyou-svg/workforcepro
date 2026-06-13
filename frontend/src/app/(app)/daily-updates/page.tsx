"use client";

import { useState } from "react";
import { api, apiError, fieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, Avatar, EmptyState, TableSkeleton } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Textarea, Select } from "@/components/ui/Field";
import { Pagination, PageMeta } from "@/components/ui/Pagination";
import { ClipboardList, Plus, Clock } from "lucide-react";
import { formatDate } from "@/lib/utils";

const today = () => new Date().toISOString().slice(0, 10);

export default function DailyUpdatesPage() {
  const { can } = useAuth();
  const { success, error } = useToast();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const isReviewer = can("daily_updates.view");

  const { data, loading, reload } = useFetch(
    async () => {
      const params = new URLSearchParams({ page: String(page), per_page: "15" });
      if (isReviewer && status) params.set("filter[status]", status);
      return (await api.get(`${isReviewer ? "/daily-updates" : "/daily-updates/mine"}?${params.toString()}`)).data;
    },
    [isReviewer, page, status]
  );

  const updates: Record<string, unknown>[] = (data?.data as Record<string, unknown>[]) ?? [];
  const meta = data?.meta as PageMeta | undefined;

  const [reviewTarget, setReviewTarget] = useState<Record<string, unknown> | null>(null);

  const review = async (id: number, kind: "coordinator-review" | "manager-approve", body: Record<string, unknown>) => {
    try {
      await api.post(`/daily-updates/${id}/${kind}`, body);
      success(kind === "coordinator-review" ? "Review submitted." : "Update processed.");
      reload();
    } catch (err) {
      error(apiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Daily Updates"
        subtitle={isReviewer ? "Review and approve team progress reports." : "Share what you worked on today."}
        action={<Button onClick={() => setOpen(true)}><Plus size={16} /> Submit Update</Button>}
      />

      {isReviewer && (
        <Card className="mb-6">
          <div className="p-4 flex flex-wrap items-center gap-3">
            <div className="w-44">
              <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
                <option value="">All status</option>
                <option value="submitted">Submitted</option>
                <option value="coordinator_reviewed">Coordinator Reviewed</option>
                <option value="manager_approved">Manager Approved</option>
                <option value="rejected">Rejected</option>
              </Select>
            </div>
          </div>
        </Card>
      )}

      {loading ? (
        <Card><TableSkeleton cols={3} /></Card>
      ) : updates.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ClipboardList size={24} />}
            title="No updates yet"
            subtitle="Daily updates will appear here once submitted."
            action={<Button onClick={() => setOpen(true)}><Plus size={16} /> Submit Update</Button>}
          />
        </Card>
      ) : (
        <div className="relative space-y-4">
          {updates.map((u) => {
            const employee = u.employee as Record<string, unknown> | undefined;
            const project = u.project as Record<string, unknown> | undefined;
            const task = u.task as Record<string, unknown> | undefined;
            const status = u.status as string;
            const employeeName = (employee?.name as string) ?? (employee?.full_name as string) ?? "—";
            return (
              <Card key={u.id as number} className="p-5">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-3">
                    <Avatar name={employeeName} size={40} />
                    <div>
                      <p className="font-semibold text-ink-900">{employeeName}</p>
                      <p className="text-xs text-ink-500 flex items-center gap-1.5">
                        <Clock size={12} /> {formatDate(u.date as string)}
                        {project?.name ? ` · ${project.name as string}` : ""}
                        {task?.title ? ` · ${task.title as string}` : ""}
                      </p>
                    </div>
                  </div>
                  <StatusBadge value={status} />
                </div>

                <div className="mt-4 space-y-3 text-sm">
                  <Block label="Work Completed" value={u.work_completed as string} />
                  {u.hours_worked != null && <p className="text-ink-600"><span className="text-ink-400">Hours worked:</span> {String(u.hours_worked)}h</p>}
                  {u.challenges ? <Block label="Challenges" value={u.challenges as string} /> : null}
                  {u.blockers ? <Block label="Blockers" value={u.blockers as string} /> : null}
                  {u.tomorrow_plan ? <Block label="Tomorrow's Plan" value={u.tomorrow_plan as string} /> : null}
                  {u.coordinator_remarks ? <Block label="Coordinator Remarks" value={u.coordinator_remarks as string} /> : null}
                  {u.manager_remarks ? <Block label="Manager Remarks" value={u.manager_remarks as string} /> : null}
                </div>

                {isReviewer && (status === "submitted" || status === "coordinator_reviewed") && (
                  <div className="mt-4 pt-4 border-t border-[var(--border)] flex justify-end">
                    {status === "submitted" ? (
                      <Button variant="outline" onClick={() => setReviewTarget(u)}>Coordinator Review</Button>
                    ) : (
                      <div className="flex gap-2">
                        <Button variant="danger" onClick={() => review(u.id as number, "manager-approve", { action: "reject" })}>Reject</Button>
                        <Button onClick={() => review(u.id as number, "manager-approve", { action: "approve" })}>Approve</Button>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Pagination meta={meta} page={page} onChange={setPage} />

      <UpdateModal
        open={open}
        onClose={() => setOpen(false)}
        onSaved={() => { setOpen(false); reload(); success("Update submitted."); }}
        onError={error}
      />

      <CoordinatorReviewModal
        target={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onSubmit={async (remarks) => {
          if (!reviewTarget) return;
          await review(reviewTarget.id as number, "coordinator-review", { coordinator_remarks: remarks });
          setReviewTarget(null);
        }}
      />
    </div>
  );
}

function Block({ label, value }: { label: string; value: string }) {
  // Render point-wise text (pasted from Notepad etc.) as a clean bullet list,
  // preserving the writer's line breaks. Single-line text stays a paragraph.
  const lines = (value ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const isList = lines.length > 1;

  return (
    <div>
      <p className="text-xs text-ink-400 mb-1">{label}</p>
      {isList ? (
        <ul className="list-disc pl-5 space-y-1 text-ink-700 text-sm leading-relaxed">
          {lines.map((l, i) => (
            <li key={i}>{l.replace(/^[-•*]\s*/, "")}</li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-700 whitespace-pre-wrap text-sm leading-relaxed">{value}</p>
      )}
    </div>
  );
}

function CoordinatorReviewModal({ target, onClose, onSubmit }: { target: Record<string, unknown> | null; onClose: () => void; onSubmit: (remarks: string) => Promise<void> }) {
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(remarks);
      setRemarks("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={!!target} onClose={onClose} title="Coordinator Review" size="sm">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Coordinator Remarks"><Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Add your review remarks…" required /></Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Submit Review</Button>
        </div>
      </form>
    </Modal>
  );
}

function UpdateModal({ open, onClose, onSaved, onError }: { open: boolean; onClose: () => void; onSaved: () => void; onError: (m: string) => void }) {
  const [form, setForm] = useState({ project_id: "", task_id: "", date: today(), work_completed: "", hours_worked: "", challenges: "", blockers: "", tomorrow_plan: "" });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const { data: projectsData } = useFetch(async () => (await api.get("/projects")).data, []);
  const { data: tasksData } = useFetch(async () => (await api.get("/tasks")).data, []);
  const projects: Record<string, unknown>[] = (projectsData?.data as Record<string, unknown>[]) ?? [];
  const tasks: Record<string, unknown>[] = (tasksData?.data as Record<string, unknown>[]) ?? [];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      await api.post("/daily-updates", {
        ...form,
        task_id: form.task_id || null,
        hours_worked: form.hours_worked ? Number(form.hours_worked) : null,
      });
      onSaved();
      setForm({ project_id: "", task_id: "", date: today(), work_completed: "", hours_worked: "", challenges: "", blockers: "", tomorrow_plan: "" });
    } catch (err) {
      setErrors(fieldErrors(err));
      onError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Submit Daily Update">
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
        <Field label="Project" error={errors.project_id?.[0]}>
          <Select value={form.project_id} onChange={(e) => set("project_id", e.target.value)} required>
            <option value="">Select project…</option>
            {projects.map((p) => <option key={p.id as number} value={p.id as number}>{p.name as string}</option>)}
          </Select>
        </Field>
        <Field label="Task (optional)" error={errors.task_id?.[0]}>
          <Select value={form.task_id} onChange={(e) => set("task_id", e.target.value)}>
            <option value="">None</option>
            {tasks.map((t) => <option key={t.id as number} value={t.id as number}>{t.title as string}</option>)}
          </Select>
        </Field>
        <Field label="Date" error={errors.date?.[0]}><Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} required /></Field>
        <Field label="Hours Worked" error={errors.hours_worked?.[0]}><Input type="number" min="0" step="0.5" value={form.hours_worked} onChange={(e) => set("hours_worked", e.target.value)} /></Field>
        <div className="sm:col-span-2">
          <Field label="Work Completed" error={errors.work_completed?.[0]} hint="Write point-wise (one item per line). You can paste directly from Notepad — your line breaks are kept and shown as bullets.">
            <Textarea rows={6} value={form.work_completed} onChange={(e) => set("work_completed", e.target.value)} placeholder={"- Completed task A\n- Reviewed PR\n- Updated docs"} required />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Challenges" error={errors.challenges?.[0]}><Textarea value={form.challenges} onChange={(e) => set("challenges", e.target.value)} /></Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Blockers" error={errors.blockers?.[0]}><Textarea value={form.blockers} onChange={(e) => set("blockers", e.target.value)} /></Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Tomorrow's Plan" error={errors.tomorrow_plan?.[0]}><Textarea value={form.tomorrow_plan} onChange={(e) => set("tomorrow_plan", e.target.value)} /></Field>
        </div>
        <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Submit Update</Button>
        </div>
      </form>
    </Modal>
  );
}
