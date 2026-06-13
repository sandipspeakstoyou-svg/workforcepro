"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api, API_URL } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { PageLoader, Avatar, EmptyState } from "@/components/ui/Misc";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { ArrowLeft, FolderKanban, Users, ListChecks, FileText, Wallet, ExternalLink } from "lucide-react";
import { formatDate, formatCurrency, titleCase } from "@/lib/utils";

type Rec = Record<string, unknown>;

const storageUrl = (p?: string | null) => (p ? `${API_URL.replace("/api/v1", "")}/storage/${p}` : null);

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const projectQ = useFetch(async () => (await api.get(`/projects/${id}`)).data.data as Rec, [id]);
  const tasksQ = useFetch(async () => {
    try {
      return (await api.get(`/tasks?filter[project_id]=${id}&per_page=100`)).data.data as Rec[];
    } catch {
      return [];
    }
  }, [id]);
  const docsQ = useFetch(async () => {
    try {
      return (await api.get(`/projects/${id}/documents`)).data.data as Rec[];
    } catch {
      return [];
    }
  }, [id]);
  const paymentsQ = useFetch(async () => {
    try {
      return (await api.get(`/projects/${id}/payments`)).data.data as Rec | null;
    } catch {
      return null;
    }
  }, [id]);

  if (projectQ.loading) return <PageLoader />;
  const p = projectQ.data;
  if (!p) return <EmptyState icon={<FolderKanban size={24} />} title="Project not found" subtitle="This project may have been removed." />;

  const manager = (p.project_manager as Rec) ?? null;
  const members = (p.members as Rec[]) ?? [];
  const tasks = tasksQ.data ?? [];
  const docs = docsQ.data ?? [];
  const payments = paymentsQ.data;
  const rollup = (payments?.rollup as Rec) ?? null;
  const progress = Math.min(100, Math.max(0, Number(p.progress ?? 0)));

  return (
    <div>
      <button onClick={() => router.push("/projects")} className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-800 mb-4">
        <ArrowLeft size={16} /> Back to Projects
      </button>

      {/* Header */}
      <Card className="p-6 mb-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold text-ink-900">{p.name as string}</h1>
                <StatusBadge value={p.status as string} />
                <StatusBadge value={p.priority as string} />
              </div>
              <p className="text-ink-500 mt-1">
                {(p.client_name as string) ?? "—"}
                {p.code ? <span className="ml-2 font-mono text-sm text-ink-400">{p.code as string}</span> : null}
              </p>
            </div>
          </div>

          <div className="max-w-md">
            <div className="flex items-center justify-between text-xs text-ink-500 mb-1.5">
              <span>Progress</span>
              <span className="font-medium text-ink-700">{progress}%</span>
            </div>
            <div className="h-2 rounded-full bg-ink-100 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Overview */}
        <Card>
          <CardHeader title="Overview" />
          <div className="p-5 grid grid-cols-2 gap-y-3 text-sm">
            <Detail label="Start Date" value={formatDate(p.start_date as string)} />
            <Detail label="End Date" value={formatDate(p.end_date as string)} />
            <Detail label="Project Manager" value={(manager?.name as string) ?? "—"} />
            <Detail label="Status" value={titleCase(p.status as string)} />
            <Detail label="Priority" value={titleCase(p.priority as string)} />
            <Detail label="Progress" value={`${progress}%`} />
            {p.contract_value != null && <Detail label="Contract Value" value={formatCurrency(p.contract_value as number)} />}
            {p.payment_status != null && <Detail label="Payment Status" value={titleCase(p.payment_status as string)} />}
            {p.description ? (
              <div className="col-span-2 pt-2">
                <p className="text-xs text-ink-400">Description</p>
                <p className="text-ink-800 whitespace-pre-line">{p.description as string}</p>
              </div>
            ) : null}
          </div>
        </Card>

        {/* Team Members */}
        <Card>
          <CardHeader title="Team Members" action={<Users size={18} className="text-ink-400" />} />
          <div className="p-5">
            {members.length === 0 ? (
              <p className="text-sm text-ink-400">No team members assigned.</p>
            ) : (
              <div className="space-y-3">
                {members.map((m, i) => (
                  <div key={(m.employee_id as number) ?? i} className="flex items-center gap-3">
                    <Avatar name={m.name as string} size={36} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink-800 truncate">{(m.name as string) ?? "—"}</p>
                      <p className="text-xs text-ink-400 capitalize">{(m.role as string)?.replace(/_/g, " ") ?? "Member"}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Tasks */}
        <Card className="lg:col-span-2">
          <CardHeader title="Tasks" action={<ListChecks size={18} className="text-ink-400" />} />
          <div className="p-0">
            {tasks.length === 0 ? (
              <p className="text-sm text-ink-400 p-5">No tasks for this project yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-ink-500 border-b border-[var(--border)]">
                      <th className="px-5 py-3 font-medium">Title</th>
                      <th className="px-5 py-3 font-medium">Assignee</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {tasks.map((t) => {
                      const assignee = t.assignee as Rec | undefined;
                      return (
                        <tr key={t.id as number} className="hover:bg-ink-50/60">
                          <td className="px-5 py-3 font-medium text-ink-900">
                            <Link href={`/tasks/${t.id}`} className="hover:text-brand-600">{t.title as string}</Link>
                          </td>
                          <td className="px-5 py-3 text-ink-600">{(assignee?.name as string) ?? (assignee?.full_name as string) ?? "—"}</td>
                          <td className="px-5 py-3"><StatusBadge value={t.status as string} /></td>
                          <td className="px-5 py-3 text-ink-600">{formatDate(t.due_date as string)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Card>

        {/* Documents */}
        <Card className={rollup ? "lg:col-span-1" : "lg:col-span-2"}>
          <CardHeader title="Documents" action={<FileText size={18} className="text-ink-400" />} />
          <div className="p-5">
            {docs.length === 0 ? (
              <p className="text-sm text-ink-400">No documents uploaded.</p>
            ) : (
              <div className="space-y-2">
                {docs.map((d, i) => {
                  const href = (d.url as string) || storageUrl(d.file_path as string);
                  return (
                    <div key={(d.id as number) ?? i} className="flex items-center justify-between text-sm border-b border-[var(--border)] pb-2 last:border-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText size={15} className="text-brand-500 shrink-0" />
                        <span className="text-ink-700 truncate">{(d.title as string) ?? (d.original_name as string) ?? "Document"}</span>
                      </div>
                      {href ? (
                        <a href={href} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline text-xs inline-flex items-center gap-1 shrink-0">
                          Open <ExternalLink size={12} />
                        </a>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>

        {/* Payments rollup */}
        {rollup && (
          <Card className="lg:col-span-1">
            <CardHeader title="Payments" action={<Wallet size={18} className="text-ink-400" />} />
            <div className="p-5 grid grid-cols-2 gap-y-3 text-sm">
              <Detail label="Contract Value" value={formatCurrency(rollup.contract_value as number)} />
              <Detail label="Received" value={formatCurrency(rollup.received as number)} />
              <Detail label="Due" value={formatCurrency(rollup.due as number)} />
              <Detail label="Payment Status" value={titleCase(rollup.payment_status as string)} />
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-xs text-ink-400">{label}</p>
      <p className="text-ink-800 font-medium">{value || "—"}</p>
    </div>
  );
}
