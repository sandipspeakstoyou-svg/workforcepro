"use client";

import { useState } from "react";
import { api, apiError } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, EmptyState, TableSkeleton, Avatar } from "@/components/ui/Misc";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { StatCard } from "@/components/ui/StatCard";
import { Field, Input, Textarea, Select } from "@/components/ui/Field";
import {
  PhoneCall,
  Search,
  ArrowRight,
  Clock,
  Mail,
  Users,
  Trophy,
  Layers,
  Eye,
  Calendar,
  StickyNote,
  MessageSquare,
  Globe,
  Plus,
} from "lucide-react";
import { formatDate, titleCase } from "@/lib/utils";

const STATUSES = [
  "new",
  "contacted",
  "follow_up",
  "qualified",
  "proposal_sent",
  "negotiation",
  "won",
  "lost",
] as const;

const ACTIVITY_TYPES = ["call", "email", "meeting", "note", "whatsapp"] as const;
const OUTCOMES = [
  "connected",
  "no_answer",
  "busy",
  "switched_off",
  "wrong_number",
  "interested",
  "not_interested",
  "na",
] as const;

interface Assignee {
  id: number;
  name: string;
}

interface Enquiry {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  subject: string | null;
  message: string | null;
  source: string | null;
  is_lead: boolean;
  status: string;
  assignee: Assignee | null;
  activities_count: number;
  next_follow_up_at: string | null;
  created_at: string;
}

interface Activity {
  id: number;
  type: string;
  outcome: string | null;
  note: string | null;
  from_status: string | null;
  to_status: string | null;
  next_follow_up_at: string | null;
  user: Assignee | null;
  created_at: string;
}

interface EnquiryDetail extends Enquiry {
  activities: Activity[];
}

interface Pipeline {
  statuses: string[];
  pipeline: Record<string, number>;
  total: number;
  leads: number;
  new_enquiries: number;
  won: number;
}

interface Meta {
  from?: number;
  to?: number;
  total?: number;
  last_page?: number;
}

const ACTIVITY_ICON: Record<string, React.ReactNode> = {
  call: <PhoneCall size={14} />,
  email: <Mail size={14} />,
  meeting: <Users size={14} />,
  note: <StickyNote size={14} />,
  whatsapp: <MessageSquare size={14} />,
};

export default function AdminEnquiriesPage() {
  const { user } = useAuth();
  const { success, error } = useToast();

  const [tab, setTab] = useState<"enquiries" | "leads">("enquiries");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<number | null>(null);

  const isSuperAdmin = user?.role === "super_admin";

  const { data: pipelineRes, reload: reloadPipeline } = useFetch(
    async () => (isSuperAdmin ? (await api.get("/admin/enquiries/pipeline")).data : null),
    [isSuperAdmin]
  );
  const pipeline: Pipeline | undefined = pipelineRes?.data;

  const isLead = tab === "leads" ? 1 : 0;
  const { data: listRes, loading, reload: reloadList } = useFetch(async () => {
    if (!isSuperAdmin) return null;
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    params.set("filter[is_lead]", String(isLead));
    if (tab === "leads" && statusFilter) params.set("filter[status]", statusFilter);
    params.set("per_page", "10");
    params.set("page", String(page));
    return (await api.get(`/admin/enquiries?${params.toString()}`)).data;
  }, [isSuperAdmin, tab, search, statusFilter, page]);

  const rows: Enquiry[] = listRes?.data ?? [];
  const meta: Meta | undefined = listRes?.meta;

  const reloadAll = () => {
    reloadList();
    reloadPipeline();
  };

  if (!isSuperAdmin) {
    return (
      <div>
        <PageHeader
          title="Website Enquiries"
          subtitle="Leads captured from the WorkForcePro website."
        />
        <Card>
          <EmptyState
            icon={<Globe size={24} />}
            title="Access restricted"
            subtitle="This area is reserved for platform super admins."
          />
        </Card>
      </div>
    );
  }

  const switchTab = (t: "enquiries" | "leads") => {
    setTab(t);
    setPage(1);
    setStatusFilter("");
  };

  const convert = async (id: number) => {
    try {
      await api.post(`/admin/enquiries/${id}/convert`);
      success("Enquiry converted to lead.");
      reloadAll();
    } catch (e) {
      error(apiError(e));
    }
  };

  return (
    <div>
      <PageHeader
        title="Website Enquiries"
        subtitle="Leads captured from the WorkForcePro website."
      />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard
          label="New Enquiries"
          value={pipeline?.new_enquiries ?? 0}
          icon={<Globe size={22} />}
          tone="amber"
          hint="Awaiting first contact"
        />
        <StatCard label="Active Leads" value={pipeline?.leads ?? 0} icon={<Users size={22} />} tone="brand" />
        <StatCard label="Won" value={pipeline?.won ?? 0} icon={<Trophy size={22} />} tone="emerald" />
        <StatCard label="Total" value={pipeline?.total ?? 0} icon={<Layers size={22} />} tone="violet" />
      </div>

      {/* Pipeline strip */}
      <Card className="mb-6">
        <CardHeader title="Pipeline" subtitle="Enquiry distribution across stages." />
        <div className="flex flex-wrap gap-2 p-5">
          {STATUSES.map((s) => (
            <div
              key={s}
              className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-ink-50/60 px-3 py-1.5 text-sm"
            >
              <span className="text-ink-700">{titleCase(s)}</span>
              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                {pipeline?.pipeline?.[s] ?? 0}
              </span>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        {/* Tabs + filters */}
        <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] p-4">
          <div className="flex rounded-lg border border-[var(--border)] p-1">
            {(["enquiries", "leads"] as const).map((t) => (
              <button
                key={t}
                onClick={() => switchTab(t)}
                className={
                  "rounded-md px-4 py-1.5 text-sm font-medium transition " +
                  (tab === t ? "bg-brand-500 text-white" : "text-ink-600 hover:bg-ink-50")
                }
              >
                {titleCase(t)}
              </button>
            ))}
          </div>

          <div className="relative max-w-xs flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, email, phone…"
              className="pl-10"
            />
          </div>

          {tab === "leads" && (
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="max-w-[180px]"
            >
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {titleCase(s)}
                </option>
              ))}
            </Select>
          )}
        </div>

        {loading ? (
          <TableSkeleton cols={6} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<Globe size={24} />}
            title={tab === "leads" ? "No leads found" : "No enquiries found"}
            subtitle={
              tab === "leads"
                ? "Convert website enquiries to start building your pipeline."
                : "New enquiries from the WorkForcePro website will appear here."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-500 border-b border-[var(--border)]">
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Contact</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Next Follow-up</th>
                  <th className="px-5 py-3 font-medium">Activities</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-ink-50/60">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={r.name} size={36} />
                        <div>
                          <p className="font-medium text-ink-900">{r.name}</p>
                          <p className="text-xs text-ink-500">{r.company_name ?? "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-ink-600">
                      <p>{r.email ?? "—"}</p>
                      <p className="text-xs text-ink-500">{r.phone ?? "—"}</p>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge value={r.status} />
                    </td>
                    <td className="px-5 py-3 text-ink-600">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={13} className="text-ink-400" />
                        {formatDate(r.next_follow_up_at)}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-ink-600">{r.activities_count}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        {tab === "enquiries" && (
                          <Button variant="outline" onClick={() => convert(r.id)}>
                            <ArrowRight size={14} /> Convert
                          </Button>
                        )}
                        <Button variant="ghost" onClick={() => setDetailId(r.id)}>
                          <Eye size={14} /> View
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta && (meta.last_page ?? 1) > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-[var(--border)] text-sm">
            <span className="text-ink-500">
              Showing {meta.from}–{meta.to} of {meta.total}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button
                variant="outline"
                disabled={page >= (meta.last_page ?? 1)}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      <DetailModal id={detailId} onClose={() => setDetailId(null)} onMutated={reloadAll} />
    </div>
  );
}

function DetailModal({
  id,
  onClose,
  onMutated,
}: {
  id: number | null;
  onClose: () => void;
  onMutated: () => void;
}) {
  const { success, error } = useToast();
  const open = id !== null;

  const { data, loading, reload } = useFetch(async () => {
    if (id === null) return null;
    return (await api.get(`/admin/enquiries/${id}`)).data;
  }, [id]);

  const detail: EnquiryDetail | undefined = data?.data;

  // Status updater state
  const [statusForm, setStatusForm] = useState({ status: "", note: "", next_follow_up_at: "" });
  const [statusBusy, setStatusBusy] = useState(false);

  // Activity logger state
  const [actForm, setActForm] = useState({ type: "call", outcome: "", note: "", next_follow_up_at: "" });
  const [actBusy, setActBusy] = useState(false);

  const afterMutate = () => {
    reload();
    onMutated();
  };

  const submitStatus = async () => {
    if (id === null || !statusForm.status) return;
    setStatusBusy(true);
    try {
      const payload: Record<string, unknown> = {
        status: statusForm.status,
        note: statusForm.note || undefined,
        next_follow_up_at: statusForm.next_follow_up_at || undefined,
      };
      await api.post(`/admin/enquiries/${id}/status`, payload);
      success("Status updated.");
      setStatusForm({ status: "", note: "", next_follow_up_at: "" });
      afterMutate();
    } catch (e) {
      error(apiError(e));
    } finally {
      setStatusBusy(false);
    }
  };

  const submitActivity = async () => {
    if (id === null) return;
    setActBusy(true);
    try {
      const payload: Record<string, unknown> = {
        type: actForm.type,
        outcome: actForm.outcome || undefined,
        note: actForm.note || undefined,
        next_follow_up_at: actForm.next_follow_up_at || undefined,
      };
      await api.post(`/admin/enquiries/${id}/activities`, payload);
      success("Activity logged.");
      setActForm({ type: "call", outcome: "", note: "", next_follow_up_at: "" });
      afterMutate();
    } catch (e) {
      error(apiError(e));
    } finally {
      setActBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Enquiry Details" size="lg">
      {loading || !detail ? (
        <TableSkeleton cols={2} rows={4} />
      ) : (
        <div className="space-y-6">
          {/* Contact + status overview */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <Avatar name={detail.name} size={44} />
              <div>
                <p className="font-semibold text-ink-900">{detail.name}</p>
                <p className="text-sm text-ink-500">{detail.company_name ?? "—"}</p>
              </div>
            </div>
            <StatusBadge value={detail.status} />
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            <Detail label="Email" value={detail.email ?? "—"} />
            <Detail label="Phone" value={detail.phone ?? "—"} />
            <Detail label="Source" value={detail.source ? titleCase(detail.source) : "—"} />
            <Detail label="Assignee" value={detail.assignee?.name ?? "—"} />
            <Detail label="Next Follow-up" value={formatDate(detail.next_follow_up_at)} />
            <Detail label="Received" value={formatDate(detail.created_at)} />
          </div>

          {(detail.subject || detail.message) && (
            <div className="rounded-xl bg-ink-50/60 p-4">
              {detail.subject && <p className="font-medium text-ink-800">{detail.subject}</p>}
              {detail.message && <p className="mt-1 text-sm text-ink-600">{detail.message}</p>}
            </div>
          )}

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Status updater */}
            <div className="rounded-xl border border-[var(--border)] p-4">
              <h4 className="mb-3 font-semibold text-ink-800">Update Status</h4>
              <div className="space-y-3">
                <Field label="Status">
                  <Select
                    value={statusForm.status}
                    onChange={(e) => setStatusForm((f) => ({ ...f, status: e.target.value }))}
                  >
                    <option value="">Select status…</option>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {titleCase(s)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Next Follow-up">
                  <Input
                    type="date"
                    value={statusForm.next_follow_up_at}
                    onChange={(e) => setStatusForm((f) => ({ ...f, next_follow_up_at: e.target.value }))}
                  />
                </Field>
                <Field label="Note">
                  <Textarea
                    value={statusForm.note}
                    onChange={(e) => setStatusForm((f) => ({ ...f, note: e.target.value }))}
                  />
                </Field>
                <div className="flex justify-end">
                  <Button loading={statusBusy} disabled={!statusForm.status} onClick={submitStatus}>
                    <ArrowRight size={14} /> Update
                  </Button>
                </div>
              </div>
            </div>

            {/* Activity logger */}
            <div className="rounded-xl border border-[var(--border)] p-4">
              <h4 className="mb-3 font-semibold text-ink-800">Log Activity</h4>
              <div className="space-y-3">
                <Field label="Type">
                  <Select
                    value={actForm.type}
                    onChange={(e) => setActForm((f) => ({ ...f, type: e.target.value }))}
                  >
                    {ACTIVITY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {titleCase(t)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Outcome">
                  <Select
                    value={actForm.outcome}
                    onChange={(e) => setActForm((f) => ({ ...f, outcome: e.target.value }))}
                  >
                    <option value="">No outcome</option>
                    {OUTCOMES.map((o) => (
                      <option key={o} value={o}>
                        {titleCase(o)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Next Follow-up">
                  <Input
                    type="date"
                    value={actForm.next_follow_up_at}
                    onChange={(e) => setActForm((f) => ({ ...f, next_follow_up_at: e.target.value }))}
                  />
                </Field>
                <Field label="Note">
                  <Textarea
                    value={actForm.note}
                    onChange={(e) => setActForm((f) => ({ ...f, note: e.target.value }))}
                  />
                </Field>
                <div className="flex justify-end">
                  <Button variant="outline" loading={actBusy} onClick={submitActivity}>
                    <Plus size={14} /> Log Activity
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Activity timeline */}
          <div>
            <h4 className="mb-3 font-semibold text-ink-800">Activity Timeline</h4>
            {detail.activities.length === 0 ? (
              <p className="rounded-xl bg-ink-50/60 p-4 text-sm text-ink-500">No activity recorded yet.</p>
            ) : (
              <ol className="space-y-4">
                {detail.activities.map((a) => (
                  <li key={a.id} className="flex gap-3">
                    <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                      {ACTIVITY_ICON[a.type] ?? <StickyNote size={14} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-ink-800">{titleCase(a.type)}</span>
                        {a.outcome && a.outcome !== "na" && (
                          <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs text-ink-600">
                            {titleCase(a.outcome)}
                          </span>
                        )}
                        {a.from_status && a.to_status && (
                          <span className="inline-flex items-center gap-1 text-xs text-ink-500">
                            {titleCase(a.from_status)} <ArrowRight size={11} /> {titleCase(a.to_status)}
                          </span>
                        )}
                      </div>
                      {a.note && <p className="mt-0.5 text-sm text-ink-600">{a.note}</p>}
                      {a.next_follow_up_at && (
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-ink-500">
                          <Calendar size={11} /> Follow-up {formatDate(a.next_follow_up_at)}
                        </p>
                      )}
                      <p className="mt-0.5 text-xs text-ink-400">
                        {a.user?.name ?? "—"} · {formatDate(a.created_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-ink-400">{label}</p>
      <p className="text-ink-800">{value}</p>
    </div>
  );
}
