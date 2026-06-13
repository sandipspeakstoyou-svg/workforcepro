"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api, apiError } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageLoader, Avatar, EmptyState } from "@/components/ui/Misc";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Field, Textarea } from "@/components/ui/Field";
import { ArrowLeft, ListChecks, MessageSquare, FolderKanban } from "lucide-react";
import { formatDate, titleCase } from "@/lib/utils";

type Rec = Record<string, unknown>;

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { success, error } = useToast();
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);

  const taskQ = useFetch(async () => {
    try {
      // timeline returns the task with embedded comments when available
      const res = (await api.get(`/tasks/${id}/timeline`)).data.data as Rec;
      if (res && (res.id || res.title)) return res;
    } catch {
      /* fall through to plain task fetch */
    }
    return (await api.get(`/tasks/${id}`)).data.data as Rec;
  }, [id]);

  const commentsQ = useFetch(async () => {
    try {
      return (await api.get(`/tasks/${id}/comments`)).data.data as Rec[];
    } catch {
      return [];
    }
  }, [id]);

  if (taskQ.loading) return <PageLoader />;
  const t = taskQ.data;
  if (!t) return <EmptyState icon={<ListChecks size={24} />} title="Task not found" subtitle="This task may have been removed." />;

  const project = (t.project as Rec) ?? null;
  const assignee = (t.assignee as Rec) ?? null;
  const createdBy = (t.created_by as Rec) ?? null;

  // Comments: prefer embedded timeline comments, else the dedicated query.
  const embedded = (t.comments as Rec[]) ?? (t.timeline as Rec[]) ?? null;
  const comments = (embedded && embedded.length >= 0 ? embedded : commentsQ.data) ?? [];

  const addComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setPosting(true);
    try {
      await api.post(`/tasks/${id}/comments`, { body });
      setBody("");
      success("Comment added.");
      commentsQ.reload();
      taskQ.reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setPosting(false);
    }
  };

  return (
    <div>
      <button onClick={() => router.push("/tasks")} className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-800 mb-4">
        <ArrowLeft size={16} /> Back to Tasks
      </button>

      {/* Header */}
      <Card className="p-6 mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-ink-900">{t.title as string}</h1>
          <StatusBadge value={t.status as string} />
          <StatusBadge value={t.priority as string} />
        </div>
        {project ? (
          <p className="text-ink-500 mt-1">
            <Link href={`/projects/${project.id}`} className="inline-flex items-center gap-1 hover:text-brand-600">
              <FolderKanban size={14} /> {project.name as string}
            </Link>
          </p>
        ) : null}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Details */}
        <Card>
          <CardHeader title="Details" />
          <div className="p-5 grid grid-cols-2 gap-y-3 text-sm">
            <Detail label="Project" value={(project?.name as string) ?? "—"} />
            <Detail label="Assignee" value={(assignee?.name as string) ?? (assignee?.full_name as string) ?? "—"} />
            <Detail label="Status" value={titleCase(t.status as string)} />
            <Detail label="Priority" value={titleCase(t.priority as string)} />
            <Detail label="Due Date" value={formatDate(t.due_date as string)} />
            <Detail label="Completed At" value={t.completed_at ? formatDate(t.completed_at as string) : "—"} />
            <Detail label="Estimated Hours" value={t.estimated_hours != null ? String(t.estimated_hours) : "—"} />
            <Detail label="Actual Hours" value={t.actual_hours != null ? String(t.actual_hours) : "—"} />
            <Detail label="Created By" value={(createdBy?.name as string) ?? "—"} />
            {t.description ? (
              <div className="col-span-2 pt-2">
                <p className="text-xs text-ink-400">Description</p>
                <p className="text-ink-800 whitespace-pre-line">{t.description as string}</p>
              </div>
            ) : null}
          </div>
        </Card>

        {/* Comments */}
        <Card>
          <CardHeader title="Comments" action={<MessageSquare size={18} className="text-ink-400" />} />
          <div className="p-5">
            {comments.length === 0 ? (
              <p className="text-sm text-ink-400 mb-4">No comments yet. Be the first to add one.</p>
            ) : (
              <div className="space-y-4 mb-5">
                {comments.map((c, i) => {
                  const user = (c.user as Rec) ?? null;
                  return (
                    <div key={(c.id as number) ?? i} className="flex gap-3">
                      <Avatar name={(user?.name as string) ?? "?"} size={32} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-medium text-ink-800">{(user?.name as string) ?? "Unknown"}</span>
                          <span className="text-xs text-ink-400">{formatDate(c.created_at as string)}</span>
                        </div>
                        <p className="text-sm text-ink-700 whitespace-pre-line mt-0.5">{c.body as string}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={addComment} className="border-t border-[var(--border)] pt-4">
              <Field label="Add a comment">
                <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a comment…" />
              </Field>
              <div className="flex justify-end mt-3">
                <Button type="submit" loading={posting} disabled={!body.trim()}>Post Comment</Button>
              </div>
            </form>
          </div>
        </Card>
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
