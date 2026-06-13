"use client";

import { useState } from "react";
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
import { Megaphone, Plus, Search } from "lucide-react";
import { formatDate, titleCase } from "@/lib/utils";

const accent: Record<string, string> = {
  urgent: "border-l-rose-500",
  important: "border-l-amber-500",
  normal: "border-l-brand-500",
};

export default function AnnouncementsPage() {
  const { can } = useAuth();
  const { success, error } = useToast();
  const canCreate = can("announcements.create");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("");
  const [page, setPage] = useState(1);

  const feedQ = useFetch(async () => {
    const params = new URLSearchParams({ page: String(page), per_page: "15" });
    if (search) params.set("search", search);
    if (priority) params.set("filter[priority]", priority);
    return (await api.get(`/announcements/feed?${params.toString()}`)).data;
  }, [search, priority, page]);
  const items: Record<string, unknown>[] = feedQ.data?.data ?? [];
  const meta = feedQ.data?.meta as PageMeta | undefined;

  return (
    <div>
      <PageHeader
        title="Announcements"
        subtitle="Company news and updates."
        action={canCreate ? <Button onClick={() => setOpen(true)}><Plus size={16} /> New Announcement</Button> : undefined}
      />

      <Card className="mb-6">
        <div className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search announcements…"
              className="pl-10"
            />
          </div>
          <div className="w-44">
            <Select value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1); }}>
              <option value="">All priorities</option>
              <option value="normal">Normal</option>
              <option value="important">Important</option>
              <option value="urgent">Urgent</option>
            </Select>
          </div>
        </div>
      </Card>

      {feedQ.loading ? (
        <Card><TableSkeleton cols={1} rows={4} /></Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Megaphone size={24} />}
            title="No announcements"
            subtitle="There are no published announcements for you right now."
            action={canCreate ? <Button onClick={() => setOpen(true)}><Plus size={16} /> New Announcement</Button> : undefined}
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((a) => {
            const priority = (a.priority as string) ?? "normal";
            return (
              <Card key={a.id as number} className={`p-5 border-l-4 ${accent[priority] ?? accent.normal}`}>
                <div className="flex items-start justify-between gap-4">
                  <h3 className="font-semibold text-ink-900">{a.title as string}</h3>
                  <StatusBadge value={priority} />
                </div>
                <p className="mt-2 text-sm text-ink-700 whitespace-pre-line">{a.body as string}</p>
                <div className="mt-3 flex items-center gap-3 text-xs text-ink-500">
                  <span>{titleCase(a.scope as string)}</span>
                  <span>·</span>
                  <span>{formatDate((a.published_at as string) ?? (a.created_at as string))}</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Pagination meta={meta} page={page} onChange={setPage} />

      {canCreate && (
        <AnnouncementModal
          open={open}
          onClose={() => setOpen(false)}
          onSaved={() => { setOpen(false); feedQ.reload(); success("Announcement published."); }}
          onError={error}
        />
      )}
    </div>
  );
}

function AnnouncementModal({
  open,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  onError: (m: string) => void;
}) {
  const [form, setForm] = useState({ title: "", body: "", scope: "company", priority: "normal" });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      await api.post("/announcements", { ...form, is_published: true });
      onSaved();
      setForm({ title: "", body: "", scope: "company", priority: "normal" });
    } catch (err) {
      setErrors(fieldErrors(err));
      onError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New Announcement">
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Field label="Title" error={errors.title?.[0]}>
            <Input value={form.title} onChange={(e) => set("title", e.target.value)} required />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Body" error={errors.body?.[0]}>
            <Textarea value={form.body} onChange={(e) => set("body", e.target.value)} required />
          </Field>
        </div>
        <Field label="Scope" error={errors.scope?.[0]}>
          <Select value={form.scope} onChange={(e) => set("scope", e.target.value)}>
            <option value="company">Company</option>
            <option value="department">Department</option>
            <option value="branch">Branch</option>
          </Select>
        </Field>
        <Field label="Priority" error={errors.priority?.[0]}>
          <Select value={form.priority} onChange={(e) => set("priority", e.target.value)}>
            <option value="normal">Normal</option>
            <option value="important">Important</option>
            <option value="urgent">Urgent</option>
          </Select>
        </Field>
        <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Publish</Button>
        </div>
      </form>
    </Modal>
  );
}
