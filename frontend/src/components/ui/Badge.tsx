import { cn, titleCase } from "@/lib/utils";

const tones: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700",
  present: "bg-emerald-50 text-emerald-700",
  approved: "bg-emerald-50 text-emerald-700",
  paid: "bg-emerald-50 text-emerald-700",
  completed: "bg-emerald-50 text-emerald-700",
  delivered: "bg-emerald-50 text-emerald-700",
  closed: "bg-ink-100 text-ink-600",
  locked: "bg-emerald-50 text-emerald-700",
  pending: "bg-amber-50 text-amber-700",
  submitted: "bg-amber-50 text-amber-700",
  in_progress: "bg-brand-50 text-brand-700",
  generated: "bg-brand-50 text-brand-700",
  half_day: "bg-amber-50 text-amber-700",
  draft: "bg-ink-100 text-ink-600",
  inactive: "bg-ink-100 text-ink-600",
  rejected: "bg-rose-50 text-rose-700",
  cancelled: "bg-rose-50 text-rose-700",
  absent: "bg-rose-50 text-rose-700",
  suspended: "bg-rose-50 text-rose-700",
  outside: "bg-rose-50 text-rose-700",
  blocked: "bg-rose-50 text-rose-700",
  critical: "bg-rose-50 text-rose-700",
  high: "bg-amber-50 text-amber-700",
  medium: "bg-brand-50 text-brand-700",
  low: "bg-ink-100 text-ink-600",
};

export function StatusBadge({ value, className }: { value?: string | null; className?: string }) {
  if (!value) return <span className="badge bg-ink-100 text-ink-500">—</span>;
  const tone = tones[value] ?? "bg-ink-100 text-ink-600";
  return <span className={cn("badge", tone, className)}>{titleCase(value)}</span>;
}
