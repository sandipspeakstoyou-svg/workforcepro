"use client";

import { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { PageHeader } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Holiday {
  id: number;
  date: string;
  name: string;
  type: string;
}

interface Birthday {
  id: number;
  name: string;
  date: string;
}

interface Celebrations {
  birthdays_month: Birthday[];
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface Cell {
  date: Date;
  inMonth: boolean;
  key: string; // YYYY-MM-DD
}

/** Local-time YYYY-MM-DD key (avoids UTC shift from toISOString). */
function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Month/day key for matching birthdays regardless of year. */
function monthDayKey(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function buildWeeks(year: number, month: number): Cell[][] {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Total cells = leading blanks (weekday of the 1st) + days, rounded up to whole weeks.
  const lead = first.getDay();
  const totalCells = Math.ceil((lead + daysInMonth) / 7) * 7;

  const start = new Date(first);
  start.setDate(1 - lead); // Sunday on/before the 1st

  const weeks: Cell[][] = [];
  const cursor = new Date(start);
  for (let i = 0; i < totalCells; i++) {
    if (i % 7 === 0) weeks.push([]);
    weeks[weeks.length - 1].push({
      date: new Date(cursor),
      inMonth: cursor.getMonth() === month,
      key: dayKey(cursor),
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return weeks;
}

export default function CalendarPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const holidaysQ = useFetch(async () => {
    const res = await api.get(`/holidays?year=${year}`);
    return res.data.data as Holiday[];
  }, [year]);

  const celebrationsQ = useFetch(async () => {
    const res = await api.get("/dashboard/celebrations");
    return res.data.data as Celebrations;
  }, []);

  const todayKey = dayKey(now);

  const holidaysByDay = useMemo(() => {
    const map: Record<string, Holiday[]> = {};
    for (const h of holidaysQ.data ?? []) {
      const d = new Date(h.date);
      if (isNaN(d.getTime())) continue;
      const k = dayKey(d);
      (map[k] ??= []).push(h);
    }
    return map;
  }, [holidaysQ.data]);

  const birthdaysByMonthDay = useMemo(() => {
    const map: Record<string, Birthday[]> = {};
    for (const b of celebrationsQ.data?.birthdays_month ?? []) {
      const k = monthDayKey(b.date);
      if (!k) continue;
      (map[k] ??= []).push(b);
    }
    return map;
  }, [celebrationsQ.data]);

  const weeks = useMemo(() => buildWeeks(year, month), [year, month]);

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };
  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  return (
    <div>
      <PageHeader title="Company Calendar" subtitle="Holidays, optional days and birthdays at a glance." />

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <h2 className="text-lg font-bold text-ink-900 tracking-tight">
            {MONTHS[month]} {year}
          </h2>
          <div className="flex items-center gap-2">
            <button type="button" onClick={prevMonth} className="btn-outline px-2.5" aria-label="Previous month">
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => { setYear(now.getFullYear()); setMonth(now.getMonth()); }}
              className="btn-outline"
            >
              Today
            </button>
            <button type="button" onClick={nextMonth} className="btn-outline px-2.5" aria-label="Next month">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-px rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--border)]">
          {WEEKDAYS.map((w) => (
            <div key={w} className="bg-ink-50 px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-ink-500">
              {w}
            </div>
          ))}
          {weeks.flat().map((cell) => {
            const dayHolidays = holidaysByDay[cell.key] ?? [];
            const dayBirthdays = birthdaysByMonthDay[monthDayKey(cell.key)] ?? [];
            const isToday = cell.key === todayKey;
            return (
              <div
                key={cell.key}
                className={`min-h-[96px] bg-white p-1.5 align-top ${cell.inMonth ? "" : "bg-ink-50/50"}`}
              >
                <div className="flex justify-end">
                  <span
                    className={`inline-grid size-6 place-items-center rounded-full text-xs ${
                      isToday
                        ? "bg-brand-500 text-white font-semibold"
                        : cell.inMonth
                          ? "text-ink-700"
                          : "text-ink-300"
                    }`}
                  >
                    {cell.date.getDate()}
                  </span>
                </div>
                <div className="mt-1 space-y-1">
                  {dayHolidays.map((h) => (
                    <div
                      key={`h-${h.id}`}
                      title={h.name}
                      className={`truncate rounded px-1.5 py-0.5 text-[11px] font-medium ${
                        h.type === "optional"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {h.name}
                    </div>
                  ))}
                  {dayBirthdays.map((b) => (
                    <div
                      key={`b-${b.id}`}
                      title={`${b.name}'s birthday`}
                      className="truncate rounded px-1.5 py-0.5 text-[11px] font-medium bg-brand-50 text-brand-700"
                    >
                      🎂 {b.name}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
          <span className="flex items-center gap-1.5 text-xs text-ink-600">
            <span className="size-2.5 rounded-sm bg-rose-500" /> Holiday
          </span>
          <span className="flex items-center gap-1.5 text-xs text-ink-600">
            <span className="size-2.5 rounded-sm bg-amber-500" /> Optional Holiday
          </span>
          <span className="flex items-center gap-1.5 text-xs text-ink-600">
            <span className="size-2.5 rounded-sm bg-brand-500" /> Birthday
          </span>
        </div>
      </Card>
    </div>
  );
}
