export type Role =
  | "super_admin"
  | "company_admin"
  | "hr_manager"
  | "accounts"
  | "marketing"
  | "developer"
  | "team_lead"
  | "coordinator"
  | "manager"
  | "employee";

export interface PlanFeatures {
  payroll: boolean;
  attendance: boolean;
  leave: boolean;
  pf: boolean;
  esic: boolean;
  pt: boolean;
  projects: boolean;
  daily_updates: boolean;
  productivity: boolean;
}

export interface Subscription {
  status: string;
  billing_cycle: string;
  plan: string | null;
  ends_at: string | null;
  is_active: boolean;
  features: Partial<PlanFeatures>;
}

export interface Company {
  id: number;
  name: string;
  company_code: string;
  currency?: string;
  timezone?: string;
}

export interface User {
  id: number;
  name: string;
  email: string | null;
  mobile: string | null;
  role: Role;
  company: Company | null;
  employee_id: number | null;
  subscription: Subscription | null;
  permissions: string[];
}

export interface Paginated<T> {
  data: T[];
  meta?: {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    from: number | null;
    to: number | null;
  };
}
