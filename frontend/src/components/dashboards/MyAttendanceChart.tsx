"use client";

import { api } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { Card, CardHeader } from "@/components/ui/Card";
import { formatDate, titleCase } from "@/lib/utils";

interface Day {
  date: string;
  status: string;
  hours: number | null;
  type?: string | null;
}

interface MyAttendance {
  days: Day[];
  summary: {
    present_days: number;
    total_days: number;
    attendance_pct: number;
    total_hours: number;
  };
}

const HOURS_CAP = 9;

const STATUS_COLOR: Record<string, string> = {
  present: "bg-emerald-500",
  half_day: "bg-amber-500",
  leave: "bg-brand-500",
  absent: "bg-ink-200",
};

const LEGEND: { status: string; label: string }[] = [
  { status: "present", label: "Present" },
  { status: "half_day", label: "Half day" },
  { status: "leave", label: "Leave" },
  { status: "absent", label: "Absent" },
];

export function MyAttendanceChart() {
  const { data, loading } = useFetch(async () => {
    const res = await api.get("/dashboard/my-attendance?days=30");
    return res.data.data as MyAttendance;
  }, []);

  const summary = data?.summary;
  const days = data?.days ?? [];

  return (
    <Card>
      <CardHeader title="My Attendance" subtitle="Last 30 days." />
      <div className="p-5">
        <div className="flex flex-wrap items-end gap-6">
          <div>
            <p className="text-4xl font-bold text-ink-900 tracking-tight leading-none">
              {loading ? "—" : `${summary?.attendance_pct ?? 0}%`}
            </p>
            <p className="text-xs text-ink-500 mt-1">Attendance rate</p>
          </div>
          <div className="text-sm">
            <p className="font-semibold text-ink-800">
              {loading ? "—" : `${summary?.present_days ?? 0} / ${summary?.total_days ?? 0}`}
            </p>
            <p className="text-xs text-ink-500">Days present</p>
          </div>
          <div className="text-sm">
            <p className="font-semibold text-ink-800">{loading ? "—" : `${summary?.total_hours ?? 0}h`}</p>
            <p className="text-xs text-ink-500">Total hours</p>
          </div>
        </div>

        <div className="mt-6">
          {loading ? (
            <div className="shimmer h-28 rounded-lg" />
          ) : days.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-400">No attendance recorded in this period.</p>
          ) : (
            <div className="flex items-end gap-1 h-28">
              {days.map((d) => {
                const hours = Math.max(0, Number(d.hours ?? 0));
                const pct = Math.min(hours / HOURS_CAP, 1) * 100;
                const color = STATUS_COLOR[d.status] ?? "bg-ink-200";
                return (
                  <div
                    key={d.date}
                    title={`${formatDate(d.date)} · ${titleCase(d.status)} · ${hours}h`}
                    className="flex-1 min-w-0 h-full flex items-end"
                  >
                    <div
                      className={`w-full rounded-sm ${color} transition-all`}
                      style={{ height: `${Math.max(pct, hours > 0 ? 6 : 4)}%`, opacity: hours > 0 ? 1 : 0.5 }}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5">
          {LEGEND.map((l) => (
            <span key={l.status} className="flex items-center gap-1.5 text-xs text-ink-500">
              <span className={`size-2.5 rounded-sm ${STATUS_COLOR[l.status]}`} /> {l.label}
            </span>
          ))}
        </div>
      </div>
    </Card>
  );
}
