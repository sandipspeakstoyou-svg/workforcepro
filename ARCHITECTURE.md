# WorkForcePro — System Architecture

## 1. Overview
WorkForcePro is a **multi-tenant SaaS HRMS**. A single Laravel API + MySQL database serves many companies (tenants). Data is isolated per company via a `company_id` column on every tenant-owned table plus an automatic global scope. A Next.js admin/portal consumes the REST API; a Flutter app will consume the same API later. Every feature is API-first.

```
┌─────────────┐   ┌─────────────┐   ┌──────────────┐
│ Next.js Web │   │ Flutter App │   │ Super Admin  │
└──────┬──────┘   └──────┬──────┘   └──────┬───────┘
       │  HTTPS / JSON (Sanctum Bearer token)│
       └──────────────┬──────────────────────┘
                ┌──────▼───────┐
                │  Laravel 12  │  REST API, Services, Policies
                │  Sanctum     │  TenantScope + Subscription middleware
                └──────┬───────┘
          ┌────────────┼─────────────┐
     ┌────▼────┐  ┌────▼────┐   ┌────▼────┐
     │  MySQL  │  │ Queue   │   │ Storage │
     │ (tenant │  │ (DB)    │   │ (docs)  │
     │  scoped)│  └─────────┘   └─────────┘
     └─────────┘
```

## 2. Tenancy Model
- **Single database, shared schema.** Every tenant table has `company_id`.
- `BelongsToCompany` trait adds a global Eloquent scope filtering by `auth()->user()->company_id`, and auto-fills `company_id` on create.
- Super Admin (company_id = null, role super_admin) bypasses the scope.
- `EnsureTenantContext` middleware resolves the company from the authenticated user.

## 3. Auth Flow (OTP)
1. `POST /auth/request-otp` → body: `company_code`, `identifier` (mobile or email). System resolves user within that company, generates 6-digit OTP (expiry, cooldown, rate limit). **Dev mode: OTP returned in response + logged.**
2. `POST /auth/verify-otp` → returns Sanctum token + user + company + subscription state.
3. `POST /auth/forgot-password` → OTP based reset.
4. After login the client must **check in** before other features unlock (`requires_checkin` flag in `/auth/me`).

## 4. Roles & Permissions
| Role | Scope |
|------|-------|
| Super Admin | Platform owner, all companies, plans, payments |
| Company Admin | Full access within own company |
| HR Manager | HR modules (employees, attendance, leave, payroll) |
| Coordinator | Projects/tasks/daily-updates review |
| Manager | Team approvals, productivity |
| Employee | Self-service portal |

Implemented with `spatie/laravel-permission`, roles/permissions scoped per company. Policies guard every module.

## 5. Subscription Gate
- `Plan` defines limits (employee/branch/storage) and feature flags (payroll/attendance/leave/pf/esic/projects/daily-updates/productivity).
- `Subscription` (trial/monthly/yearly) has status + period.
- `EnsureActiveSubscription` middleware blocks all HRMS routes when inactive; whitelist: login, plans, billing, payments, subscription-status.
- `CheckFeature:flag` middleware gates module routes by plan feature.

## 6. Core Engines
- **Geofencing:** Haversine distance(lat,lng → branch lat,lng) vs `attendance_radius`. Classifies Office/WFH/Field/Outside.
- **Payroll:** component-based salary structure → gross → statutory deductions → net. Generate→Approve→Lock.
- **PF/ESIC/PT:** all rates configurable per company (no hardcoding); PT uses state slab tables.
- **Productivity:** aggregates tasks + attendance + daily updates into metrics.
- **Reporting:** generic report builder → Excel/CSV/PDF exporters with filters, group-by, totals.

## 7. API Conventions
- Envelope: `{ success, message, data, meta?, errors? }`
- Pagination meta, `?search=`, `?filter[field]=`, `?sort=-created_at`.
- Eloquent API Resources for transformers. FormRequest validation. Versioned under `/api/v1`.

## 8. Module → Table Map (high level)
companies, branches, departments, designations, users, roles, permissions, otps,
plans, subscriptions, payments, employees, employee_documents, salary_structures,
salary_components, attendances, shifts, leave_types, leave_balances, leaves,
payrolls, payroll_items, pf_settings, esic_settings, pt_slabs, projects, tasks,
task_comments, daily_updates, announcements, notifications, report_presets.

## 9. Deployment Targets
- **Shared hosting:** public/ as docroot, queue via `database` + cron `schedule:run` / `queue:work --once`.
- **VPS:** nginx + php-fpm + supervisor for queues + MySQL.
- Frontend: Next.js static/SSR on Node or exported; `.env` API base URL.

See `PLAN.md` for phase-by-phase build status.
