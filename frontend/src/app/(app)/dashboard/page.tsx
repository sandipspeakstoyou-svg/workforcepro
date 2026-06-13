"use client";

import { useAuth } from "@/lib/auth";
import { CompanyDashboard } from "@/components/dashboards/CompanyDashboard";
import { EmployeeDashboard } from "@/components/dashboards/EmployeeDashboard";

export default function DashboardPage() {
  const { user } = useAuth();
  if (!user) return null;

  const isManagerial = ["company_admin", "hr_manager", "manager", "coordinator", "accounts", "marketing", "team_lead"].includes(user.role);
  return isManagerial ? <CompanyDashboard /> : <EmployeeDashboard />;
}
