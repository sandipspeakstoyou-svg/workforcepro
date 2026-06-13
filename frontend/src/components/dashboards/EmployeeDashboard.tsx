"use client";

import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useFetch } from "@/lib/hooks";
import { PageHeader } from "@/components/ui/Misc";
import { StatCard } from "@/components/ui/StatCard";
import { Card, CardHeader } from "@/components/ui/Card";
import { MyAttendanceChart } from "@/components/dashboards/MyAttendanceChart";
import { CelebrationsCard } from "@/components/dashboards/CelebrationsCard";
import { Clock, ListChecks, CalendarDays, TrendingUp } from "lucide-react";
import { formatTime } from "@/lib/utils";

export function EmployeeDashboard() {
  const { user } = useAuth();

  const { data } = useFetch(async () => {
    const [today, prod] = await Promise.allSettled([
      api.get("/attendance/today"),
      api.get("/productivity/employee"),
    ]);
    return {
      today: today.status === "fulfilled" ? today.value.data.data : null,
      prod: prod.status === "fulfilled" ? prod.value.data.data : null,
    };
  }, []);

  const att = data?.today?.attendance;
  const m = data?.prod;

  return (
    <div>
      <PageHeader title={`Hello, ${user?.name?.split(" ")[0]}`} subtitle="Your workspace at a glance." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6">
        <StatCard label="Checked in at" value={att?.check_in?.at ? formatTime(att.check_in.at) : "—"} icon={<Clock size={22} />} tone="emerald" hint={att?.check_in?.type} />
        <StatCard label="Tasks pending" value={m?.tasks_pending ?? "—"} icon={<ListChecks size={22} />} tone="amber" />
        <StatCard label="Tasks completed" value={m?.tasks_completed ?? "—"} icon={<TrendingUp size={22} />} tone="brand" />
        <StatCard label="Attendance %" value={m ? `${m.attendance_percentage}%` : "—"} icon={<CalendarDays size={22} />} tone="violet" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Today" />
          <div className="p-5 space-y-3 text-sm">
            <Row label="Check in" value={att?.check_in?.at ? formatTime(att.check_in.at) : "Not yet"} />
            <Row label="Check out" value={att?.check_out?.at ? formatTime(att.check_out.at) : "—"} />
            <Row label="Location" value={att?.check_in?.type ?? "—"} />
            <Row label="Status" value={att?.status ?? "—"} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Quick links" />
          <div className="p-4 grid gap-2">
            <Link href="/attendance" className="btn-outline justify-start">My attendance</Link>
            <Link href="/leave" className="btn-outline justify-start">Apply for leave</Link>
            <Link href="/daily-updates" className="btn-outline justify-start">Submit daily update</Link>
            <Link href="/payroll" className="btn-outline justify-start">My payslips</Link>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 mt-6">
        <MyAttendanceChart />
        <CelebrationsCard />
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-ink-500">{label}</span>
      <span className="font-medium text-ink-800 capitalize">{value}</span>
    </div>
  );
}
