"use client";

import { useState } from "react";
import { api, apiError, fieldErrors, downloadFile, API_URL } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, Avatar, EmptyState, TableSkeleton } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { StatCard } from "@/components/ui/StatCard";
import { Field, Input, Textarea, Select } from "@/components/ui/Field";
import { Award, Trophy, Star, Medal, Download, Plus, Trash2, Search } from "lucide-react";
import { formatDate, formatCurrency } from "@/lib/utils";

type AwardType = "award" | "reward" | "achievement" | "appreciation";

interface AwardEmployee {
  id: number;
  first_name: string;
  last_name?: string | null;
  photo?: string | null;
}

interface AwardItem {
  id: number;
  type: AwardType;
  title: string;
  description?: string | null;
  award_date?: string | null;
  reward_value?: number | string | null;
  employee?: AwardEmployee | null;
  issuer?: { id: number; name: string } | null;
}

interface EmployeeOption {
  id: number;
  full_name: string;
  employee_code: string;
}

const STORAGE_BASE = API_URL.replace("/api/v1", "");

const typeMeta: Record<AwardType, { label: string; icon: typeof Award; ribbon: string; chip: string; iconWrap: string }> = {
  award: {
    label: "Award",
    icon: Trophy,
    ribbon: "from-amber-400 to-amber-600",
    chip: "bg-amber-50 text-amber-700",
    iconWrap: "bg-amber-100 text-amber-600",
  },
  reward: {
    label: "Reward",
    icon: Medal,
    ribbon: "from-emerald-400 to-emerald-600",
    chip: "bg-emerald-50 text-emerald-700",
    iconWrap: "bg-emerald-100 text-emerald-600",
  },
  achievement: {
    label: "Achievement",
    icon: Star,
    ribbon: "from-violet-400 to-violet-600",
    chip: "bg-violet-50 text-violet-700",
    iconWrap: "bg-violet-100 text-violet-600",
  },
  appreciation: {
    label: "Appreciation",
    icon: Award,
    ribbon: "from-brand-400 to-brand-600",
    chip: "bg-brand-50 text-brand-700",
    iconWrap: "bg-brand-100 text-brand-600",
  },
};

const typeOf = (t: string): AwardType => (t in typeMeta ? (t as AwardType) : "award");

function photoSrc(photo?: string | null) {
  return photo ? `${STORAGE_BASE}/storage/${photo}` : null;
}

function isThisMonth(date?: string | null) {
  if (!date) return false;
  const d = new Date(date);
  if (isNaN(d.getTime())) return false;
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

const todayISO = () => new Date().toISOString().slice(0, 10);

export default function AwardsPage() {
  const { user } = useAuth();
  const role = user?.role ?? "";
  const isManager = ["company_admin", "hr_manager", "manager", "coordinator"].includes(role);
  const canIssue = ["company_admin", "hr_manager"].includes(role);

  if (isManager) return <ManagerView canIssue={canIssue} />;
  return <EmployeeView />;
}

/* ---------------------------------------------------------------- Manager view */

function ManagerView({ canIssue }: { canIssue: boolean }) {
  const { success, error } = useToast();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const { data, loading, reload } = useFetch(
    async () =>
      (
        await api.get(
          `/awards?search=${encodeURIComponent(search)}&filter[type]=${type}&page=${page}&per_page=12`
        )
      ).data,
    [search, type, page]
  );

  const awards: AwardItem[] = data?.data ?? [];
  const meta = data?.meta as Record<string, number> | undefined;

  const total = meta?.total ?? awards.length;
  const thisMonth = awards.filter((a) => isThisMonth(a.award_date)).length;
  const rewards = awards.filter((a) => a.type === "reward").length;

  const remove = async (id: number) => {
    if (!window.confirm("Delete this award? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      await api.delete(`/awards/${id}`);
      success("Award removed.");
      reload();
    } catch (err) {
      error(apiError(err));
    } finally {
      setDeletingId(null);
    }
  };

  const certificate = async (id: number) => {
    try {
      await downloadFile(`/awards/${id}/certificate`, `certificate-${id}.pdf`);
    } catch (err) {
      error(apiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Awards & Recognition"
        subtitle="Celebrate and reward your team's outstanding work."
        action={canIssue ? <Button onClick={() => setOpen(true)}><Plus size={16} /> Issue Award</Button> : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        <StatCard label="Total Awards" value={total} icon={<Trophy size={22} />} tone="amber" />
        <StatCard label="This Month" value={thisMonth} icon={<Star size={22} />} tone="violet" hint="On this page" />
        <StatCard label="Rewards" value={rewards} icon={<Medal size={22} />} tone="emerald" hint="On this page" />
      </div>

      <Card className="mb-6">
        <div className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search awards…"
              className="pl-10"
            />
          </div>
          <div className="w-44">
            <Select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
              <option value="">All types</option>
              <option value="award">Award</option>
              <option value="reward">Reward</option>
              <option value="achievement">Achievement</option>
              <option value="appreciation">Appreciation</option>
            </Select>
          </div>
        </div>
      </Card>

      {loading ? (
        <Card><TableSkeleton cols={3} rows={4} /></Card>
      ) : awards.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Trophy size={24} />}
            title="No awards yet"
            subtitle="Start recognising great work — issue your first award."
            action={canIssue ? <Button onClick={() => setOpen(true)}><Plus size={16} /> Issue Award</Button> : undefined}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {awards.map((a) => (
            <AwardCard
              key={a.id}
              award={a}
              showEmployee
              onCertificate={() => certificate(a.id)}
              onDelete={canIssue ? () => remove(a.id) : undefined}
              deleting={deletingId === a.id}
            />
          ))}
        </div>
      )}

      {meta && (meta.last_page ?? 1) > 1 && (
        <div className="flex items-center justify-between mt-6 text-sm">
          <span className="text-ink-500">
            Showing {meta.from}–{meta.to} of {meta.total}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <Button variant="outline" disabled={page >= (meta.last_page ?? 1)} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      )}

      {canIssue && (
        <IssueAwardModal
          key={open ? "open" : "closed"}
          open={open}
          onClose={() => setOpen(false)}
          onSaved={() => { setOpen(false); reload(); success("Award issued. Congratulations to the recipient!"); }}
          onError={error}
        />
      )}
    </div>
  );
}

/* --------------------------------------------------------------- Employee view */

function EmployeeView() {
  const { error } = useToast();
  const { data, loading } = useFetch(async () => (await api.get("/awards/mine")).data, []);
  const awards: AwardItem[] = data?.data ?? [];

  const certificate = async (id: number) => {
    try {
      await downloadFile(`/awards/${id}/certificate`, `certificate-${id}.pdf`);
    } catch (err) {
      error(apiError(err));
    }
  };

  return (
    <div>
      <PageHeader title="My Awards" subtitle="Your recognitions and rewards." />

      {!loading && awards.length > 0 && (
        <div className="card mb-6 p-6 bg-gradient-to-br from-brand-500/10 to-brand-600/5 border-brand-200">
          <div className="flex items-center gap-4">
            <div className="size-12 rounded-2xl grid place-items-center bg-brand-100 text-brand-600">
              <Trophy size={24} />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink-900 tracking-tight">
                You have {awards.length} recognition{awards.length === 1 ? "" : "s"} 🎉
              </p>
              <p className="text-ink-500 mt-0.5">Keep up the great work!</p>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <Card><TableSkeleton cols={3} rows={3} /></Card>
      ) : awards.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Trophy size={24} />}
            title="No awards yet — keep up the great work!"
            subtitle="Your recognitions will appear here once your team celebrates your contributions."
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {awards.map((a) => (
            <AwardCard key={a.id} award={a} onCertificate={() => certificate(a.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- Award card */

function AwardCard({
  award,
  showEmployee,
  onCertificate,
  onDelete,
  deleting,
}: {
  award: AwardItem;
  showEmployee?: boolean;
  onCertificate: () => void;
  onDelete?: () => void;
  deleting?: boolean;
}) {
  const meta = typeMeta[typeOf(award.type)];
  const Icon = meta.icon;
  const emp = award.employee;
  const empName = emp ? `${emp.first_name} ${emp.last_name ?? ""}`.trim() : null;
  const hasValue = award.reward_value !== null && award.reward_value !== undefined && award.reward_value !== "";

  return (
    <Card className="overflow-hidden flex flex-col">
      <div className={`h-1.5 bg-gradient-to-r ${meta.ribbon}`} />
      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className={`size-11 rounded-2xl grid place-items-center shrink-0 ${meta.iconWrap}`}>
            <Icon size={22} />
          </div>
          <span className={`badge ${meta.chip}`}>{meta.label}</span>
        </div>

        <h3 className="mt-4 font-semibold text-ink-900 leading-snug">{award.title}</h3>
        {award.description && (
          <p className="mt-1.5 text-sm text-ink-600 whitespace-pre-line line-clamp-3">{award.description}</p>
        )}

        {showEmployee && empName && (
          <div className="mt-4 flex items-center gap-3">
            <Avatar name={empName} src={photoSrc(emp?.photo)} size={36} />
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink-900 truncate">{empName}</p>
              <p className="text-xs text-ink-500">Recipient</p>
            </div>
          </div>
        )}

        <div className="mt-4 space-y-1.5 text-sm text-ink-600">
          <div className="flex items-center justify-between">
            <span className="text-ink-500">Date</span>
            <span className="font-medium text-ink-700">{formatDate(award.award_date)}</span>
          </div>
          {hasValue && (
            <div className="flex items-center justify-between">
              <span className="text-ink-500">Reward</span>
              <span className="font-semibold text-emerald-600">{formatCurrency(Number(award.reward_value))}</span>
            </div>
          )}
          {award.issuer?.name && (
            <div className="flex items-center justify-between">
              <span className="text-ink-500">Issued by</span>
              <span className="font-medium text-ink-700 truncate max-w-[55%]">{award.issuer.name}</span>
            </div>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-[var(--border)] flex items-center gap-2">
          <Button variant="outline" className="flex-1 justify-center" onClick={onCertificate}>
            <Download size={16} /> Certificate
          </Button>
          {onDelete && (
            <button
              onClick={onDelete}
              disabled={deleting}
              className="text-ink-400 hover:text-rose-600 rounded-lg p-2 hover:bg-ink-100 disabled:opacity-50"
              aria-label="Delete award"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>
    </Card>
  );
}

/* ----------------------------------------------------------- Issue award modal */

type AwardForm = {
  employee_id: string;
  type: AwardType;
  title: string;
  description: string;
  award_date: string;
  reward_value: string;
};

function IssueAwardModal({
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
  const [form, setForm] = useState<AwardForm>({
    employee_id: "",
    type: "award",
    title: "",
    description: "",
    award_date: todayISO(),
    reward_value: "",
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const set = (k: keyof AwardForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const employeesQ = useFetch(
    async () => (open ? (await api.get("/employees?per_page=100")).data : null),
    [open]
  );
  const employees: EmployeeOption[] = employeesQ.data?.data ?? [];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    const payload: Record<string, unknown> = {
      employee_id: form.employee_id ? Number(form.employee_id) : null,
      type: form.type,
      title: form.title,
      description: form.description || null,
      award_date: form.award_date || null,
      reward_value: form.reward_value ? Number(form.reward_value) : null,
    };
    try {
      await api.post("/awards", payload);
      onSaved();
    } catch (err) {
      setErrors(fieldErrors(err));
      onError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Issue Award">
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Field label="Employee" error={errors.employee_id?.[0]}>
            <Select value={form.employee_id} onChange={(e) => set("employee_id", e.target.value)} required>
              <option value="">{employeesQ.loading ? "Loading…" : "Select employee…"}</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name} ({emp.employee_code})
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Type" error={errors.type?.[0]}>
          <Select value={form.type} onChange={(e) => set("type", e.target.value)}>
            <option value="award">Award</option>
            <option value="reward">Reward</option>
            <option value="achievement">Achievement</option>
            <option value="appreciation">Appreciation</option>
          </Select>
        </Field>
        <Field label="Award Date" error={errors.award_date?.[0]}>
          <Input type="date" value={form.award_date} onChange={(e) => set("award_date", e.target.value)} />
        </Field>

        <div className="sm:col-span-2">
          <Field label="Title" error={errors.title?.[0]}>
            <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Employee of the Month" required />
          </Field>
        </div>

        <div className="sm:col-span-2">
          <Field label="Description" error={errors.description?.[0]}>
            <Textarea value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Why is this person being recognised?" />
          </Field>
        </div>

        <Field label="Reward Value (₹)" error={errors.reward_value?.[0]} hint="Optional — for monetary rewards.">
          <Input type="number" min={0} value={form.reward_value} onChange={(e) => set("reward_value", e.target.value)} placeholder="0" />
        </Field>

        <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>Issue Award</Button>
        </div>
      </form>
    </Modal>
  );
}
