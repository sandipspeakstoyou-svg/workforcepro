import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon,
  tone = "brand",
  hint,
}: {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  tone?: "brand" | "emerald" | "amber" | "rose" | "violet";
  hint?: string;
}) {
  const tones: Record<string, string> = {
    brand: "from-brand-500/10 to-brand-600/5 text-brand-600",
    emerald: "from-emerald-500/10 to-emerald-600/5 text-emerald-600",
    amber: "from-amber-500/10 to-amber-600/5 text-amber-600",
    rose: "from-rose-500/10 to-rose-600/5 text-rose-600",
    violet: "from-violet-500/10 to-violet-600/5 text-violet-600",
  };
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={cn("size-12 rounded-2xl grid place-items-center bg-gradient-to-br", tones[tone])}>{icon}</div>
      <div className="min-w-0">
        <p className="text-sm text-ink-500">{label}</p>
        <p className="text-2xl font-bold text-ink-900 tracking-tight truncate">{value}</p>
        {hint && <p className="text-xs text-ink-400 mt-0.5">{hint}</p>}
      </div>
    </div>
  );
}
