"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { Avatar } from "@/components/ui/Misc";
import { Card, CardHeader } from "@/components/ui/Card";
import { Building2, Home, MapPin, CalendarOff } from "lucide-react";
import { formatTime, titleCase } from "@/lib/utils";

interface BoardPerson {
  id: number;
  name: string;
  photo?: string | null;
  check_in?: string | null;
  leave_type?: string | null;
}

interface AttendanceBoard {
  date: string;
  office: BoardPerson[];
  wfh: BoardPerson[];
  field: BoardPerson[];
  outside: BoardPerson[];
  on_leave: BoardPerson[];
  counts: { office: number; wfh: number; field: number; outside: number; on_leave: number };
}

type BucketKey = "office" | "wfh" | "field" | "on_leave";

const BUCKETS: { key: BucketKey; label: string; icon: React.ReactNode; tone: string }[] = [
  { key: "office", label: "In Office", icon: <Building2 size={16} />, tone: "bg-emerald-50 text-emerald-700" },
  { key: "wfh", label: "WFH", icon: <Home size={16} />, tone: "bg-brand-50 text-brand-700" },
  { key: "field", label: "Field", icon: <MapPin size={16} />, tone: "bg-amber-50 text-amber-700" },
  { key: "on_leave", label: "On Leave", icon: <CalendarOff size={16} />, tone: "bg-rose-50 text-rose-700" },
];

function PersonRow({ person, tab }: { person: BoardPerson; tab: BucketKey }) {
  return (
    <div className="flex items-center gap-3 px-5 py-2.5">
      <Avatar name={person.name} src={person.photo} size={34} />
      <p className="font-medium text-ink-800 truncate flex-1 min-w-0">{person.name}</p>
      {tab === "on_leave" ? (
        person.leave_type && <span className="badge bg-rose-50 text-rose-700 shrink-0">{titleCase(person.leave_type)}</span>
      ) : (
        person.check_in && <span className="text-xs text-ink-400 shrink-0">{formatTime(person.check_in)}</span>
      )}
    </div>
  );
}

export function AttendanceBoardCard() {
  const [tab, setTab] = useState<BucketKey>("office");
  const { data, loading } = useFetch(async () => {
    const res = await api.get("/dashboard/attendance-board");
    return res.data.data as AttendanceBoard;
  }, []);

  const counts = data?.counts;
  const list: BoardPerson[] = data ? (data[tab] ?? []) : [];

  return (
    <Card>
      <CardHeader title="Who's in today" subtitle="Live attendance across your team." />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-4">
        {BUCKETS.map((b) => (
          <button
            key={b.key}
            type="button"
            onClick={() => setTab(b.key)}
            className={`rounded-xl border px-3 py-3 text-left transition ${
              tab === b.key ? "border-brand-300 bg-brand-50/40" : "border-[var(--border)] hover:bg-ink-50/60"
            }`}
          >
            <span className={`inline-flex size-7 items-center justify-center rounded-lg ${b.tone}`}>{b.icon}</span>
            <p className="mt-2 text-lg font-bold text-ink-900 leading-none">{loading ? "—" : counts?.[b.key] ?? 0}</p>
            <p className="text-xs text-ink-500 mt-1">{b.label}</p>
          </button>
        ))}
      </div>

      <div className="border-t border-[var(--border)] max-h-72 overflow-y-auto">
        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="shimmer h-9 rounded-lg" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-ink-400">
            No one {tab === "on_leave" ? "on leave" : `marked as ${BUCKETS.find((b) => b.key === tab)?.label.toLowerCase()}`} today.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {list.map((p) => (
              <PersonRow key={`${tab}-${p.id}`} person={p} tab={tab} />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
