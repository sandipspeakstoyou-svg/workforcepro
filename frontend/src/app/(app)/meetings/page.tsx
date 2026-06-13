"use client";

import { useState } from "react";
import { api, apiError, fieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, EmptyState, TableSkeleton } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Textarea, Select } from "@/components/ui/Field";
import { Pagination, PageMeta } from "@/components/ui/Pagination";
import { Video, Plus, Clock, Calendar, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { formatDate, formatTime, titleCase } from "@/lib/utils";

interface Meeting {
  id: number;
  title: string;
  description: string | null;
  link: string;
  platform: "gmeet" | "zoom" | "teams" | "other";
  scheduled_at: string | null;
  duration_minutes: number | null;
  creator: { id: number; name: string } | null;
  created_at: string;
}

const platformTone: Record<string, string> = {
  gmeet: "bg-emerald-50 text-emerald-700",
  zoom: "bg-brand-50 text-brand-700",
  teams: "bg-indigo-50 text-indigo-700",
  other: "bg-ink-100 text-ink-600",
};

const platformLabel: Record<string, string> = {
  gmeet: "Google Meet",
  zoom: "Zoom",
  teams: "Microsoft Teams",
  other: "Other",
};

type MeetingForm = {
  title: string;
  link: string;
  platform: string;
  scheduled_at: string;
  duration_minutes: string;
  description: string;
};

const emptyForm: MeetingForm = {
  title: "",
  link: "",
  platform: "gmeet",
  scheduled_at: "",
  duration_minutes: "30",
  description: "",
};

export default function MeetingsPage() {
  const { user, can } = useAuth();
  const { success, error } = useToast();
  const canManage =
    ["company_admin", "hr_manager"].includes(user?.role ?? "") || can("crm.create");

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Meeting | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [page, setPage] = useState(1);

  const meetingsQ = useFetch(async () => {
    const params = new URLSearchParams({ page: String(page), per_page: "24" });
    return (await api.get(`/meetings?${params.toString()}`)).data;
  }, [page]);
  const meetings: Meeting[] = meetingsQ.data?.data ?? [];
  const meta = meetingsQ.data?.meta as PageMeta | undefined;

  const openCreate = () => {
    setEditing(null);
    setOpen(true);
  };
  const openEdit = (m: Meeting) => {
    setEditing(m);
    setOpen(true);
  };

  const remove = async (id: number) => {
    setDeletingId(id);
    try {
      await api.delete(`/meetings/${id}`);
      success("Meeting deleted.");
      meetingsQ.reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Team Meetings"
        subtitle="Scheduled video meetings for your team."
        action={canManage ? <Button onClick={openCreate}><Plus size={16} /> Add Meeting</Button> : undefined}
      />

      {meetingsQ.loading ? (
        <Card><TableSkeleton cols={3} rows={4} /></Card>
      ) : meetings.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Video size={24} />}
            title="No meetings scheduled"
            subtitle="There are no team meetings right now. Check back later."
            action={canManage ? <Button onClick={openCreate}><Plus size={16} /> Add Meeting</Button> : undefined}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {meetings.map((m) => (
            <Card key={m.id} className="p-5 flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold text-ink-900 leading-snug">{m.title}</h3>
                <span className={`badge shrink-0 ${platformTone[m.platform] ?? platformTone.other}`}>
                  {platformLabel[m.platform] ?? titleCase(m.platform)}
                </span>
              </div>

              {m.description && (
                <p className="mt-2 text-sm text-ink-600 whitespace-pre-line line-clamp-3">{m.description}</p>
              )}

              <div className="mt-4 space-y-2 text-sm text-ink-600">
                <div className="flex items-center gap-2">
                  <Calendar size={15} className="text-ink-400" />
                  <span>
                    {m.scheduled_at
                      ? `${formatDate(m.scheduled_at)} · ${formatTime(m.scheduled_at)}`
                      : "Not scheduled"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock size={15} className="text-ink-400" />
                  <span>{m.duration_minutes ? `${m.duration_minutes} min` : "—"}</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-[var(--border)] flex items-center justify-between gap-3">
                <span className="text-xs text-ink-500">Added by {m.creator?.name ?? "—"}</span>
                {canManage && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(m)}
                      className="text-ink-400 hover:text-brand-600 rounded-lg p-1.5 hover:bg-ink-100"
                      aria-label="Edit meeting"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => remove(m.id)}
                      disabled={deletingId === m.id}
                      className="text-ink-400 hover:text-rose-600 rounded-lg p-1.5 hover:bg-ink-100 disabled:opacity-50"
                      aria-label="Delete meeting"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </div>

              <a
                href={m.link}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary mt-4 w-full justify-center"
              >
                <ExternalLink size={16} /> Join Meeting
              </a>
            </Card>
          ))}
        </div>
      )}

      <Pagination meta={meta} page={page} onChange={setPage} />

      {canManage && (
        <MeetingModal
          key={editing?.id ?? "new"}
          open={open}
          meeting={editing}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            meetingsQ.reload();
            success(editing ? "Meeting updated." : "Meeting added.");
          }}
          onError={error}
        />
      )}
    </div>
  );
}

function toLocalInput(value: string | null | undefined) {
  if (!value) return "";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function MeetingModal({
  open,
  meeting,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  meeting: Meeting | null;
  onClose: () => void;
  onSaved: () => void;
  onError: (m: string) => void;
}) {
  const [form, setForm] = useState<MeetingForm>(
    meeting
      ? {
          title: meeting.title,
          link: meeting.link,
          platform: meeting.platform,
          scheduled_at: toLocalInput(meeting.scheduled_at),
          duration_minutes: meeting.duration_minutes != null ? String(meeting.duration_minutes) : "",
          description: meeting.description ?? "",
        }
      : emptyForm
  );
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const set = (k: keyof MeetingForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    const payload: Record<string, unknown> = {
      title: form.title,
      link: form.link,
      platform: form.platform,
      description: form.description || null,
      scheduled_at: form.scheduled_at || null,
      duration_minutes: form.duration_minutes ? Number(form.duration_minutes) : null,
    };
    try {
      if (meeting) await api.put(`/meetings/${meeting.id}`, payload);
      else await api.post("/meetings", payload);
      onSaved();
    } catch (err) {
      setErrors(fieldErrors(err));
      onError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={meeting ? "Edit Meeting" : "Add Meeting"}>
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Field label="Title" error={errors.title?.[0]}>
            <Input value={form.title} onChange={(e) => set("title", e.target.value)} required />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Meeting Link" error={errors.link?.[0]}>
            <Input type="url" value={form.link} onChange={(e) => set("link", e.target.value)} placeholder="https://…" required />
          </Field>
        </div>
        <Field label="Platform" error={errors.platform?.[0]}>
          <Select value={form.platform} onChange={(e) => set("platform", e.target.value)}>
            <option value="gmeet">Google Meet</option>
            <option value="zoom">Zoom</option>
            <option value="teams">Microsoft Teams</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        <Field label="Duration (minutes)" error={errors.duration_minutes?.[0]}>
          <Input type="number" min={0} value={form.duration_minutes} onChange={(e) => set("duration_minutes", e.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Scheduled At" error={errors.scheduled_at?.[0]}>
            <Input type="datetime-local" value={form.scheduled_at} onChange={(e) => set("scheduled_at", e.target.value)} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Description" error={errors.description?.[0]}>
            <Textarea value={form.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
        </div>
        <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>{meeting ? "Save Changes" : "Add Meeting"}</Button>
        </div>
      </form>
    </Modal>
  );
}
