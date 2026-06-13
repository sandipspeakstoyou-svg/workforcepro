import {
  LayoutDashboard, Users, Clock, CalendarDays, Wallet, FolderKanban,
  ListChecks, FileText, Megaphone, BarChart3, Settings, Building2,
  CreditCard, ShieldCheck, Receipt, UserCircle, PhoneCall, IdCard, Inbox,
  Video, PenSquare, CalendarRange, CalendarCheck, Landmark, Award, MapPin, Navigation,
} from "lucide-react";
import type { Role } from "./types";

export interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  roles?: Role[];        // visible to these roles (omitted = all)
  feature?: string;      // requires this plan feature
  permission?: string;   // requires this permission
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV: NavSection[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Calendar", href: "/calendar", icon: CalendarRange },
      { label: "My Profile", href: "/profile", icon: UserCircle, roles: ["employee", "manager", "coordinator", "hr_manager", "accounts", "marketing", "developer", "team_lead"] },
    ],
  },
  {
    title: "Workforce",
    items: [
      { label: "Employees", href: "/employees", icon: Users, permission: "employees.view", roles: ["company_admin", "hr_manager", "manager", "accounts"] },
      { label: "ID Cards", href: "/id-cards", icon: IdCard, permission: "employees.view", roles: ["company_admin", "hr_manager"] },
      { label: "Attendance", href: "/attendance", icon: Clock, feature: "attendance" },
      { label: "Leave", href: "/leave", icon: CalendarDays, feature: "leave" },
      { label: "Payroll", href: "/payroll", icon: Wallet, feature: "payroll" },
    ],
  },
  {
    title: "Sales & CRM",
    items: [
      { label: "CRM / Leads", href: "/crm", icon: PhoneCall, permission: "crm.view", roles: ["company_admin", "hr_manager", "accounts", "marketing"] },
      { label: "Team Meetings", href: "/meetings", icon: Video },
      { label: "On-Duty Tracking", href: "/field-tracking", icon: Navigation, roles: ["marketing", "employee", "coordinator", "manager", "developer", "team_lead"] },
      { label: "Team Locations", href: "/field-tracking/team", icon: MapPin, roles: ["company_admin", "hr_manager", "coordinator", "manager", "team_lead"] },
    ],
  },
  {
    title: "Work",
    items: [
      { label: "Projects", href: "/projects", icon: FolderKanban, feature: "projects", roles: ["company_admin", "hr_manager", "coordinator", "manager", "developer", "team_lead"] },
      { label: "Tasks", href: "/tasks", icon: ListChecks, feature: "projects", roles: ["company_admin", "coordinator", "manager", "developer", "employee", "team_lead"] },
      { label: "Daily Updates", href: "/daily-updates", icon: FileText, feature: "projects" },
      { label: "Project Payments", href: "/finance", icon: Landmark, roles: ["company_admin", "hr_manager", "accounts", "coordinator", "manager"] },
    ],
  },
  {
    title: "Insights",
    items: [
      { label: "Reports", href: "/reports", icon: BarChart3, permission: "reports.view", roles: ["company_admin", "hr_manager", "manager", "coordinator", "accounts", "marketing", "team_lead"] },
      { label: "Awards & Recognition", href: "/awards", icon: Award },
      { label: "Announcements", href: "/announcements", icon: Megaphone },
    ],
  },
  {
    title: "Administration",
    items: [
      { label: "Billing & Plans", href: "/billing", icon: CreditCard, roles: ["company_admin", "accounts"] },
      { label: "Holidays", href: "/holidays", icon: CalendarCheck, roles: ["company_admin", "hr_manager"] },
      { label: "Settings", href: "/settings", icon: Settings, roles: ["company_admin", "hr_manager"] },
      { label: "Company & Integrations", href: "/settings/company", icon: Building2, roles: ["company_admin"] },
    ],
  },
];

export const SUPERADMIN_NAV: NavSection[] = [
  {
    title: "Platform",
    items: [
      { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
      { label: "Companies", href: "/admin/companies", icon: Building2 },
      { label: "Website Enquiries", href: "/admin/enquiries", icon: Inbox },
      { label: "Plans", href: "/admin/plans", icon: ShieldCheck },
      { label: "Payments", href: "/admin/payments", icon: Receipt },
      { label: "Website CMS", href: "/admin/cms", icon: PenSquare },
    ],
  },
];
