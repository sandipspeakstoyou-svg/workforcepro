"use client";

import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useFetch } from "@/lib/hooks";
import { PageHeader } from "@/components/ui/Misc";
import { StatCard } from "@/components/ui/StatCard";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { AttendanceBoardCard } from "@/components/dashboards/AttendanceBoardCard";
import { CelebrationsCard } from "@/components/dashboards/CelebrationsCard";
import { Users, Clock, CalendarDays, Wallet, ArrowUpRight } from "lucide-react";

const today = new Date().toISOString().slice(0, 10);

export function CompanyDashboard() {
  const { user } = useAuth();

  const { data } = useFetch(async () => {
    const [emp, att, lv] = await Promise.allSettled([
      api.get("/employees?per_page=1"),
      api.get(`/attendance?from=${today}&to=${today}&per_page=1`),
      api.get("/leave?filter[status]=pending&per_page=5"),
    ]);
    return {
      employees: emp.status === "fulfilled" ? emp.value.data.meta?.total ?? 0 : 0,
      presentToday: att.status === "fulfilled" ? att.value.data.meta?.total ?? 0 : 0,
      pendingLeaves: lv.status === "fulfilled" ? lv.value.data.meta?.total ?? 0 : 0,
      recentLeaves: lv.status === "fulfilled" ? lv.value.data.data ?? [] : [],
    };
  }, []);

  return (
    <div>
      <PageHeader title={`Welcome, ${user?.name?.split(" ")[0]}`} subtitle={`Here's what's happening at ${user?.company?.name}.`} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6">
        <StatCard label="Total Employees" value={data?.employees ?? "—"} icon={<Users size={22} />} tone="brand" />
        <StatCard label="Present Today" value={data?.presentToday ?? "—"} icon={<Clock size={22} />} tone="emerald" />
        <StatCard label="Pending Leaves" value={data?.pendingLeaves ?? "—"} icon={<CalendarDays size={22} />} tone="amber" />
        <StatCard
          label="Plan"
          value={user?.subscription?.plan ?? "—"}
          icon={<Wallet size={22} />}
          tone="violet"
          hint={user?.subscription?.is_active ? "Active" : "Inactive"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Pending leave approvals" action={<Link href="/leave" className="text-sm text-brand-600 font-medium flex items-center gap-1">View all <ArrowUpRight size={14} /></Link>} />
          <div className="divide-y divide-[var(--border)]">
            {(data?.recentLeaves ?? []).length === 0 && <p className="px-5 py-8 text-center text-sm text-ink-400">No pending approvals 🎉</p>}
            {(data?.recentLeaves ?? []).map((l: Record<string, unknown>) => (
              <div key={l.id as number} className="flex items-center justify-between px-5 py-3.5">
                <div>
                  <p className="font-medium text-ink-800">{(l.employee as Record<string, unknown>)?.name as string ?? "Employee"}</p>
                  <p className="text-sm text-ink-500">{(l.leave_type as Record<string, unknown>)?.name as string} · {l.from_date as string} → {l.to_date as string}</p>
                </div>
                <StatusBadge value={l.status as string} />
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Quick actions" />
          <div className="p-4 grid gap-2">
            <Link href="/employees" className="btn-outline justify-start">Add employee</Link>
            <Link href="/attendance" className="btn-outline justify-start">View attendance</Link>
            <Link href="/payroll" className="btn-outline justify-start">Run payroll</Link>
            <Link href="/reports" className="btn-outline justify-start">Export reports</Link>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 mt-6">
        <AttendanceBoardCard />
        <CelebrationsCard />
      </div>
    </div>
  );
}
