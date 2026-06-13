"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { api, apiError, fieldErrors, API_URL, getToken } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, Avatar, EmptyState, TableSkeleton, Spinner } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Textarea, Select } from "@/components/ui/Field";
import { Pagination, PageMeta } from "@/components/ui/Pagination";
import { formatDate } from "@/lib/utils";
import { FolderKanban, Plus, Loader2, CheckCircle2, FileText, Trash2, Eye, Pencil, Search } from "lucide-react";

interface ProjectDoc {
  id: number;
  type: "scope" | "mom" | "enhancement" | "other";
  title: string;
  notes: string | null;
  doc_date: string | null;
  url: string;
  original_name: string | null;
  mime_type: string | null;
  size: number | null;
  uploader: { id: number; name: string } | null;
  created_at: string;
}

const DOC_TYPE_CHIP: Record<string, string> = {
  scope: "bg-brand-50 text-brand-700",
  mom: "bg-violet-50 text-violet-700",
  enhancement: "bg-amber-50 text-amber-700",
  other: "bg-ink-100 text-ink-600",
};

const DOC_TYPE_LABEL: Record<string, string> = {
  scope: "Scope",
  mom: "MOM",
  enhancement: "Enhancement",
  other: "Other",
};

function formatBytes(n: number | null | undefined): string {
  const bytes = Number(n ?? 0);
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export default function ProjectsPage() {
  const { can } = useAuth();
  const { success, error } = useToast();
  const [open, setOpen] = useState(false);
  const [editProject, setEditProject] = useState<Record<string, unknown> | null>(null);
  const [docsProject, setDocsProject] = useState<{ id: number; name: string } | null>(null);
  const canEdit = can("projects.update");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");

  const { data, loading, reload } = useFetch(async () => {
    const params = new URLSearchParams({ page: String(page), per_page: "12" });
    if (search) params.set("search", search);
    if (status) params.set("filter[status]", status);
    if (priority) params.set("filter[priority]", priority);
    return (await api.get(`/projects?${params.toString()}`)).data;
  }, [page, search, status, priority]);

  const projects: Record<string, unknown>[] = (data?.data as Record<string, unknown>[]) ?? [];
  const meta = data?.meta as PageMeta | undefined;
  const total = projects.length;
  const inProgress = projects.filter((p) => p.status === "in_progress").length;
  const completed = projects.filter((p) => p.status === "completed").length;

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle="Track delivery across every client engagement."
        action={can("projects.create") ? <Button onClick={() => setOpen(true)}><Plus size={16} /> New Project</Button> : undefined}
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <StatCard label="Total Projects" value={total} icon={<FolderKanban size={22} />} tone="brand" />
        <StatCard label="In Progress" value={inProgress} icon={<Loader2 size={22} />} tone="amber" />
        <StatCard label="Completed" value={completed} icon={<CheckCircle2 size={22} />} tone="emerald" />
      </div>

      <Card className="mb-6">
        <div className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search projects…"
              className="pl-10"
            />
          </div>
          <div className="w-44">
            <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All status</option>
              <option value="planned">Planned</option>
              <option value="in_progress">In Progress</option>
              <option value="on_hold">On Hold</option>
              <option value="completed">Completed</option>
              <option value="delivered">Delivered</option>
              <option value="closed">Closed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>
          <div className="w-44">
            <Select value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1); }}>
              <option value="">All priority</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </Select>
          </div>
        </div>
      </Card>

      {loading ? (
        <Card><TableSkeleton cols={3} /></Card>
      ) : projects.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FolderKanban size={24} />}
            title="No projects yet"
            subtitle="Create your first project to start tracking work."
            action={can("projects.create") ? <Button onClick={() => setOpen(true)}><Plus size={16} /> New Project</Button> : undefined}
          />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => {
            const members = (p.members as Record<string, unknown>[]) ?? [];
            const progress = Math.min(100, Math.max(0, Number(p.progress ?? 0)));
            return (
              <Card key={p.id as number} className="p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-ink-900 truncate">{p.name as string}</h3>
                    <p className="text-sm text-ink-500 truncate">{(p.client_name as string) ?? "—"}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <StatusBadge value={p.priority as string} />
                  <StatusBadge value={p.status as string} />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs text-ink-500 mb-1.5">
                    <span>Progress</span>
                    <span className="font-medium text-ink-700">{progress}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-ink-100 overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600 transition-all" style={{ width: `${progress}%` }} />
                  </div>
                </div>

                {members.length > 0 && (
                  <div className="flex items-center gap-1 pt-1">
                    {members.slice(0, 5).map((m, i) => (
                      <div key={(m.id as number) ?? i} className="-ml-1.5 first:ml-0 ring-2 ring-white rounded-full">
                        <Avatar name={(m.name as string) ?? (m.full_name as string)} size={28} />
                      </div>
                    ))}
                    {members.length > 5 && <span className="ml-2 text-xs text-ink-500">+{members.length - 5}</span>}
                  </div>
                )}

                <div className="mt-auto pt-1 border-t border-[var(--border)] flex flex-wrap gap-2">
                  <Link href={`/projects/${p.id}`} className="btn-outline flex-1">
                    <Eye size={14} /> View
                  </Link>
                  {canEdit && (
                    <Button variant="outline" className="flex-1" onClick={() => setEditProject(p)}>
                      <Pencil size={14} /> Edit
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setDocsProject({ id: p.id as number, name: p.name as string })}
                  >
                    <FileText size={14} /> Docs &amp; MOMs
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Pagination meta={meta} page={page} onChange={setPage} />

      <ProjectModal
        open={open}
        onClose={() => setOpen(false)}
        onSaved={() => { setOpen(false); reload(); success("Project created."); }}
        onError={error}
      />

      <ProjectModal
        open={editProject !== null}
        editing={editProject}
        onClose={() => setEditProject(null)}
        onSaved={() => { setEditProject(null); reload(); success("Project updated."); }}
        onError={error}
      />

      <DocumentsModal project={docsProject} onClose={() => setDocsProject(null)} />
    </div>
  );
}

function DocumentsModal({ project, onClose }: { project: { id: number; name: string } | null; onClose: () => void }) {
  const { user, can } = useAuth();
  const { success, error } = useToast();
  const projectId = project?.id ?? null;

  const canManage =
    can("projects.update") ||
    ["company_admin", "hr_manager", "coordinator"].includes(user?.role ?? "");

  const today = new Date().toISOString().slice(0, 10);
  const emptyForm = { type: "scope", title: "", doc_date: today, notes: "" };
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const isMom = form.type === "mom";

  const { data, loading, reload } = useFetch(async () => {
    if (projectId === null) return null;
    return (await api.get(`/projects/${projectId}/documents`)).data;
  }, [projectId]);

  const docs: ProjectDoc[] = (data?.data as ProjectDoc[]) ?? [];

  const upload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (projectId === null) return;
    // MOMs are text-only; every other type requires a PDF/file upload.
    if (isMom) {
      if (!form.notes.trim()) {
        error("Please type the MOM notes.");
        return;
      }
    } else if (!file) {
      error("Please choose a file to upload.");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("type", form.type);
      fd.append("title", form.title);
      if (form.doc_date) fd.append("doc_date", form.doc_date);
      if (form.notes) fd.append("notes", form.notes);
      if (!isMom && file) fd.append("file", file);

      const res = await fetch(`${API_URL}/projects/${projectId}/documents`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: fd,
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok === false) {
        error((json as { message?: string }).message ?? "Failed to save.");
        return;
      }
      setForm({ ...emptyForm, doc_date: today });
      setFile(null);
      reload();
      success(isMom ? "MOM saved" : "Document uploaded");
    } catch (err) {
      error(apiError(err));
    } finally {
      setUploading(false);
    }
  };

  const remove = async (id: number) => {
    try {
      await api.delete(`/project-documents/${id}`);
      reload();
      success("Document deleted");
    } catch (err) {
      error(apiError(err));
    }
  };

  return (
    <Modal open={project !== null} onClose={onClose} title={`Docs & MOMs — ${project?.name ?? ""}`} size="lg">
      {canManage && (
        <form onSubmit={upload} className="grid sm:grid-cols-2 gap-4 rounded-xl border border-[var(--border)] bg-ink-50/40 p-4 mb-6">
          <Field label="Type">
            <Select value={form.type} onChange={(e) => set("type", e.target.value)}>
              <option value="scope">Scope (PDF)</option>
              <option value="mom">MOM (text)</option>
              <option value="enhancement">Enhancement (PDF)</option>
              <option value="other">Other (PDF)</option>
            </Select>
          </Field>
          <Field label="Date">
            <Input type="date" value={form.doc_date} onChange={(e) => set("doc_date", e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Title">
              <Input value={form.title} onChange={(e) => set("title", e.target.value)} required placeholder={isMom ? "e.g. Kickoff MOM" : "e.g. Project Scope v1"} />
            </Field>
          </div>

          {isMom ? (
            <div className="sm:col-span-2">
              <Field label="MOM Notes" hint="Text only — minutes of the meeting">
                <Textarea
                  value={form.notes}
                  onChange={(e) => set("notes", e.target.value)}
                  rows={6}
                  required
                  placeholder={"Agenda…\nDecisions…\nAction items…"}
                />
              </Field>
            </div>
          ) : (
            <div className="sm:col-span-2">
              <Field label="Document (PDF / file)">
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.png,.jpg,.jpeg"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-sm text-ink-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100"
                />
              </Field>
            </div>
          )}

          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" loading={uploading}>{isMom ? "Save MOM" : "Upload Document"}</Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Spinner className="size-7" /></div>
      ) : docs.length === 0 ? (
        <EmptyState
          icon={<FileText size={24} />}
          title="No documents yet"
          subtitle="No documents yet — add the project scope, MOMs or enhancement docs."
        />
      ) : (
        <ol className="relative ml-2 space-y-5 border-l border-[var(--border)] pl-6">
          {docs.map((d) => (
            <li key={d.id} className="relative">
              <span className="absolute -left-[1.65rem] top-1.5 size-3 rounded-full bg-brand-500 ring-4 ring-white" />
              <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[var(--border)] p-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`badge ${DOC_TYPE_CHIP[d.type] ?? DOC_TYPE_CHIP.other}`}>
                      {DOC_TYPE_LABEL[d.type] ?? d.type}
                    </span>
                    <span className="font-medium text-ink-900">{d.title}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-500">
                    {formatDate(d.doc_date)}
                    {d.uploader && <> · {d.uploader.name}</>}
                    {d.type === "mom" ? <> · text</> : <> · {formatBytes(d.size)}</>}
                  </p>
                  {d.notes && <p className="mt-2 whitespace-pre-line text-sm text-ink-600">{d.notes}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {d.url && d.type !== "mom" && (
                    <a href={d.url} target="_blank" rel="noopener noreferrer" className="btn-outline">
                      Open
                    </a>
                  )}
                  {canManage && (
                    <button
                      onClick={() => remove(d.id)}
                      className="rounded-lg p-2 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete document"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
}

interface PhaseRow { title: string; amount: string; received_amount: string; due_date: string }
interface ExistingPhase { id: number; title: string; amount: number; received_amount: number; status: string }

const EMPTY_FORM = { name: "", client_name: "", description: "", start_date: "", end_date: "", priority: "medium", status: "planned" };

function dateInput(v: unknown): string {
  if (!v) return "";
  return String(v).slice(0, 10);
}

function ProjectModal({ open, editing, onClose, onSaved, onError }: { open: boolean; editing?: Record<string, unknown> | null; onClose: () => void; onSaved: () => void; onError: (m: string) => void }) {
  const { user } = useAuth();
  const canPhases = ["company_admin", "hr_manager", "accounts"].includes(user?.role ?? "");
  const isEdit = !!editing;
  const editId = editing?.id as number | undefined;
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [phases, setPhases] = useState<PhaseRow[]>([]);
  const [existingPhases, setExistingPhases] = useState<ExistingPhase[]>([]);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  // When opening in edit mode, prefill the form and load its existing payment phases.
  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({
        name: (editing.name as string) ?? "",
        client_name: (editing.client_name as string) ?? "",
        description: (editing.description as string) ?? "",
        start_date: dateInput(editing.start_date),
        end_date: dateInput(editing.end_date),
        priority: (editing.priority as string) ?? "medium",
        status: (editing.status as string) ?? "planned",
      });
      if (canPhases && editing.id) {
        api.get(`/projects/${editing.id}/payments`)
          .then((r) => setExistingPhases((r.data?.data as ExistingPhase[]) ?? []))
          .catch(() => setExistingPhases([]));
      }
    } else {
      setForm({ ...EMPTY_FORM });
      setExistingPhases([]);
    }
    setPhases([]);
    setErrors({});
  }, [open, editing, canPhases]);

  const addPhase = () => setPhases((p) => [...p, { title: "", amount: "", received_amount: "", due_date: "" }]);
  const removePhase = (i: number) => setPhases((p) => p.filter((_, idx) => idx !== i));
  const setPhase = (i: number, k: keyof PhaseRow, v: string) =>
    setPhases((p) => p.map((row, idx) => (idx === i ? { ...row, [k]: v } : row)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      let projectId = editId;
      if (isEdit) {
        await api.put(`/projects/${editId}`, form);
      } else {
        const { data } = await api.post("/projects", form);
        projectId = data.data.id;
      }

      // Create any payment phases added inline (admin/hr/accounts only).
      if (canPhases && projectId) {
        for (const ph of phases) {
          if (!ph.title.trim() || !ph.amount) continue;
          await api.post(`/projects/${projectId}/payments`, {
            title: ph.title,
            amount: Number(ph.amount),
            received_amount: ph.received_amount ? Number(ph.received_amount) : 0,
            due_date: ph.due_date || null,
          });
        }
      }

      onSaved();
      setForm({ ...EMPTY_FORM });
      setPhases([]);
    } catch (err) {
      setErrors(fieldErrors(err));
      onError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Edit Project" : "New Project"}>
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
        <Field label="Project Name" error={errors.name?.[0]}><Input value={form.name} onChange={(e) => set("name", e.target.value)} required /></Field>
        <Field label="Client Name" error={errors.client_name?.[0]}><Input value={form.client_name} onChange={(e) => set("client_name", e.target.value)} /></Field>
        <div className="sm:col-span-2">
          <Field label="Description" error={errors.description?.[0]}><Textarea value={form.description} onChange={(e) => set("description", e.target.value)} /></Field>
        </div>
        <Field label="Start Date" error={errors.start_date?.[0]}><Input type="date" value={form.start_date} onChange={(e) => set("start_date", e.target.value)} /></Field>
        <Field label="End Date" error={errors.end_date?.[0]}><Input type="date" value={form.end_date} onChange={(e) => set("end_date", e.target.value)} /></Field>
        <Field label="Priority" error={errors.priority?.[0]}>
          <Select value={form.priority} onChange={(e) => set("priority", e.target.value)}>
            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
          </Select>
        </Field>
        <Field label="Status" error={errors.status?.[0]}>
          <Select value={form.status} onChange={(e) => set("status", e.target.value)}>
            <option value="planned">Planned</option><option value="in_progress">In Progress</option><option value="on_hold">On Hold</option><option value="completed">Completed</option><option value="delivered">Delivered</option><option value="closed">Closed</option><option value="cancelled">Cancelled</option>
          </Select>
        </Field>
        {canPhases && (
          <div className="sm:col-span-2 border-t border-[var(--border)] pt-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="font-semibold text-ink-800 text-sm">Payment Phases <span className="text-ink-400 font-normal">(optional)</span></p>
                <p className="text-xs text-ink-400">Add billing milestones — e.g. Advance, Milestone 1, Final. Due amounts are computed automatically.</p>
              </div>
              <Button type="button" variant="outline" onClick={addPhase}><Plus size={15} /> Add Phase</Button>
            </div>

            {isEdit && existingPhases.length > 0 && (
              <div className="mb-3 space-y-2">
                <p className="text-[11px] uppercase tracking-wide text-ink-400">Existing phases</p>
                {existingPhases.map((ph) => (
                  <div key={ph.id} className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm">
                    <span className="font-medium text-ink-800 truncate">{ph.title}</span>
                    <span className="flex items-center gap-3 shrink-0 text-xs">
                      <span className="text-ink-500">₹{Number(ph.received_amount).toLocaleString("en-IN")} / ₹{Number(ph.amount).toLocaleString("en-IN")}</span>
                      <StatusBadge value={ph.status} />
                    </span>
                  </div>
                ))}
                <p className="text-[11px] text-ink-400">Manage existing phases (mark paid / partial) from Project Payments.</p>
              </div>
            )}

            {phases.length === 0 ? (
              <p className="text-xs text-ink-400 py-2">No phases added. You can also add them later from Project Payments.</p>
            ) : (
              <div className="space-y-3">
                {phases.map((ph, i) => (
                  <div key={i} className="rounded-xl border border-[var(--border)] bg-ink-50/50 p-3">
                    <div className="flex items-center gap-2 mb-2.5">
                      <span className="size-6 rounded-full bg-brand-100 text-brand-700 text-xs font-semibold grid place-items-center shrink-0">{i + 1}</span>
                      <input className="input flex-1" placeholder="Phase title (e.g. Advance, Final)" value={ph.title} onChange={(e) => setPhase(i, "title", e.target.value)} />
                      <button type="button" onClick={() => removePhase(i)} aria-label="Remove phase" className="size-9 shrink-0 grid place-items-center rounded-lg text-rose-500 hover:bg-rose-50">
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 pl-8">
                      <label className="block">
                        <span className="text-[11px] text-ink-400 mb-1 block">Amount (₹)</span>
                        <input className="input" type="number" min="0" placeholder="0" value={ph.amount} onChange={(e) => setPhase(i, "amount", e.target.value)} />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-ink-400 mb-1 block">Received (₹)</span>
                        <input className="input" type="number" min="0" placeholder="0" value={ph.received_amount} onChange={(e) => setPhase(i, "received_amount", e.target.value)} />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-ink-400 mb-1 block">Due date</span>
                        <input className="input" type="date" value={ph.due_date} onChange={(e) => setPhase(i, "due_date", e.target.value)} />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>{isEdit ? "Save Changes" : "Create Project"}</Button>
        </div>
      </form>
    </Modal>
  );
}
