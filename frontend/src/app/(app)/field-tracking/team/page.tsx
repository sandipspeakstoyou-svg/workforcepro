"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { PageHeader, EmptyState, Spinner, Avatar } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Field, Select, Input } from "@/components/ui/Field";
import { MapPin, Route as RouteIcon, Users, Clock, RefreshCw } from "lucide-react";
import { formatDateTime } from "@/lib/utils";
import { TrailMap } from "@/components/ui/TrailMap";

const LIVE_REFRESH_MS = 60 * 1000;

interface LiveRow {
  employee_id: number;
  name: string;
  code: string | null;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  recorded_at: string;
  maps_url: string;
}
interface TrailPoint {
  seq: number;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  recorded_at: string;
  maps_url: string;
}
interface Trail {
  employee: { id: number; name: string; code: string | null } | null;
  date: string;
  points: TrailPoint[];
  count: number;
  distance_km: number;
  route_url: string | null;
}
interface Emp { id: number; first_name?: string; last_name?: string; employee_code?: string }

export default function TeamLocationsPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [employeeId, setEmployeeId] = useState("");
  const [date, setDate] = useState(today);

  // Live board — auto-refreshing latest position of everyone tracked today.
  const live = useFetch(async () => (await api.get("/location/live")).data, []);
  useEffect(() => {
    const t = setInterval(() => live.reload(), LIVE_REFRESH_MS);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const liveRows: LiveRow[] = (live.data?.data as LiveRow[]) ?? [];

  // Employee list for the trail picker.
  const emps = useFetch(async () => (await api.get("/employees?per_page=200")).data, []);
  const employees: Emp[] = (emps.data?.data as Emp[]) ?? [];

  // Selected employee's trail for the chosen day.
  const trailQ = useFetch(async () => {
    if (!employeeId) return null;
    const params = new URLSearchParams({ employee_id: employeeId, date });
    return (await api.get(`/location/trail?${params.toString()}`)).data;
  }, [employeeId, date]);
  const trail = (trailQ.data?.data as Trail | undefined) ?? null;
  const points = trail?.points ?? [];

  return (
    <div>
      <PageHeader title="Team Locations" subtitle="Live field board and day-wise location trails for your team." />

      {/* Live board */}
      <Card className="mb-6">
        <div className="flex items-center justify-between p-4 border-b border-[var(--border)]">
          <h2 className="font-semibold text-ink-900 flex items-center gap-2"><MapPin size={18} className="text-emerald-500" /> Live now</h2>
          <button onClick={() => live.reload()} className="text-sm text-ink-500 hover:text-ink-800 flex items-center gap-1.5">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
        {live.loading ? (
          <div className="flex justify-center py-10"><Spinner className="size-7" /></div>
        ) : liveRows.length === 0 ? (
          <EmptyState icon={<Users size={24} />} title="Nobody on the field right now" subtitle="Active staff appear here once they go on duty and share location." />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
            {liveRows.map((r) => (
              <a key={r.employee_id} href={r.maps_url} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-[var(--border)] p-4 hover:shadow-[var(--shadow-soft)] transition-shadow">
                <div className="flex items-center gap-3">
                  <Avatar name={r.name} size={36} />
                  <div className="min-w-0">
                    <p className="font-medium text-ink-900 truncate">{r.name}</p>
                    <p className="text-xs text-ink-500">{r.code ?? "—"}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-ink-500 flex items-center gap-1"><Clock size={13} /> {formatDateTime(r.recorded_at)}</span>
                  <span className="text-brand-600 font-medium">Open map</span>
                </div>
              </a>
            ))}
          </div>
        )}
      </Card>

      {/* Trail viewer */}
      <Card className="p-5">
        <div className="flex flex-wrap items-end gap-3 mb-5">
          <div className="w-60">
            <Field label="Employee">
              <Select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
                <option value="">Select an employee…</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {`${e.first_name ?? ""} ${e.last_name ?? ""}`.trim() || `#${e.id}`}{e.employee_code ? ` (${e.employee_code})` : ""}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="w-44">
            <Field label="Date">
              <Input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
            </Field>
          </div>
          {trail?.route_url && (
            <a href={trail.route_url} target="_blank" rel="noopener noreferrer" className="btn-outline">
              <RouteIcon size={15} /> Full route on map
            </a>
          )}
        </div>

        {!employeeId ? (
          <EmptyState icon={<MapPin size={24} />} title="Pick an employee" subtitle="Choose a team member and date to see their location trail." />
        ) : trailQ.loading ? (
          <div className="flex justify-center py-10"><Spinner className="size-7" /></div>
        ) : (
          <>
            <div className="grid sm:grid-cols-3 gap-4 mb-5">
              <StatCard label="Points" value={trail?.count ?? 0} icon={<MapPin size={22} />} tone="brand" />
              <StatCard label="Distance" value={`${trail?.distance_km ?? 0} km`} icon={<RouteIcon size={22} />} tone="violet" />
              <StatCard label="On" value={trail?.date ?? date} icon={<Clock size={22} />} tone="emerald" />
            </div>

            {points.length === 0 ? (
              <EmptyState icon={<MapPin size={24} />} title="No location data" subtitle="This employee didn't share any location on the selected day." />
            ) : (
              <>
              <div className="mb-5"><TrailMap points={points} height={340} /></div>
              <ol className="relative ml-2 space-y-4 border-l border-[var(--border)] pl-6">
                {points.map((p) => (
                  <li key={p.seq} className="relative">
                    <span className="absolute -left-[1.65rem] top-1 size-6 rounded-full bg-brand-500 text-white text-[11px] font-bold grid place-items-center ring-4 ring-white">{p.seq}</span>
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] px-4 py-2.5">
                      <div>
                        <p className="text-sm font-medium text-ink-900">{formatDateTime(p.recorded_at)}</p>
                        <p className="text-xs text-ink-500">{p.latitude.toFixed(5)}, {p.longitude.toFixed(5)}{p.accuracy ? ` · ±${Math.round(p.accuracy)}m` : ""}</p>
                      </div>
                      <a href={p.maps_url} target="_blank" rel="noopener noreferrer" className="text-sm text-brand-600 font-medium hover:underline">Open in Maps</a>
                    </div>
                  </li>
                ))}
              </ol>
              </>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
