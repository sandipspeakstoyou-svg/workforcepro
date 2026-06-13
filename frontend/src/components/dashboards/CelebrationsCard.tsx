"use client";

import { api } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { Avatar, EmptyState } from "@/components/ui/Misc";
import { Card, CardHeader } from "@/components/ui/Card";
import { Cake, PartyPopper, Gift } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface Person {
  id: number;
  name: string;
  designation?: string | null;
  date: string;
  photo?: string | null;
  years?: number;
}

interface Celebrations {
  birthdays_today: Person[];
  birthdays_month: Person[];
  anniversaries_today: Person[];
  anniversaries_month: Person[];
}

function isToday(today: Person[], person: Person): boolean {
  return today.some((p) => p.id === person.id);
}

function PersonRow({ person, today, badge }: { person: Person; today: boolean; badge?: string }) {
  return (
    <div className="flex items-center gap-3 px-5 py-2.5">
      <Avatar name={person.name} src={person.photo} size={36} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="font-medium text-ink-800 truncate">{person.name}</p>
          {today && (
            <span className="badge bg-brand-50 text-brand-700 shrink-0">Today</span>
          )}
        </div>
        {person.designation && <p className="text-xs text-ink-500 truncate">{person.designation}</p>}
      </div>
      <div className="text-right shrink-0">
        <p className="text-sm font-medium text-ink-700">{formatDate(person.date, { day: "2-digit", month: "short" })}</p>
        {badge && <p className="text-xs text-ink-400">{badge}</p>}
      </div>
    </div>
  );
}

export function CelebrationsCard() {
  const { data, loading } = useFetch(async () => {
    const res = await api.get("/dashboard/celebrations");
    return res.data.data as Celebrations;
  }, []);

  const birthdays = data?.birthdays_month ?? [];
  const anniversaries = data?.anniversaries_month ?? [];
  const birthdaysToday = data?.birthdays_today ?? [];
  const anniversariesToday = data?.anniversaries_today ?? [];
  const isEmpty = !loading && birthdays.length === 0 && anniversaries.length === 0;

  return (
    <Card>
      <CardHeader title="Celebrations 🎉" subtitle="Birthdays and work anniversaries this month." />
      {loading ? (
        <div className="p-5 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="shimmer h-9 rounded-lg" />
          ))}
        </div>
      ) : isEmpty ? (
        <EmptyState icon={<PartyPopper size={24} />} title="Nothing to celebrate yet" subtitle="No birthdays or anniversaries this month." />
      ) : (
        <div className="divide-y divide-[var(--border)]">
          <div className="py-2">
            <div className="flex items-center gap-2 px-5 pt-2 pb-1 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <Cake size={14} /> Birthdays
            </div>
            {birthdays.length === 0 ? (
              <p className="px-5 py-3 text-sm text-ink-400">No birthdays this month.</p>
            ) : (
              birthdays.map((p) => <PersonRow key={`b-${p.id}`} person={p} today={isToday(birthdaysToday, p)} />)
            )}
          </div>
          <div className="py-2">
            <div className="flex items-center gap-2 px-5 pt-2 pb-1 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <Gift size={14} /> Work Anniversaries
            </div>
            {anniversaries.length === 0 ? (
              <p className="px-5 py-3 text-sm text-ink-400">No anniversaries this month.</p>
            ) : (
              anniversaries.map((p) => (
                <PersonRow
                  key={`a-${p.id}`}
                  person={p}
                  today={isToday(anniversariesToday, p)}
                  badge={p.years != null ? `${p.years} yr${p.years === 1 ? "" : "s"}` : undefined}
                />
              ))
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
