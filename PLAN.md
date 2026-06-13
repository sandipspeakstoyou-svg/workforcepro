# WorkForcePro — Build Plan & Status Tracker

> **Product:** Production-ready multi-tenant SaaS HRMS
> **Stack:** Laravel 12 (API) + MySQL + Sanctum + Razorpay  •  Next.js 15 + TypeScript + Tailwind  •  Flutter-ready APIs
> **Started:** 2026-06-13
> **Legend:** `[ ]` todo · `[~]` in progress · `[x]` done · `[!]` blocked

---

## Environment (verified)
- [x] PHP 8.2.12 (CLI) with required extensions (pdo_mysql, gd, mbstring, intl, bcmath, gd, zip, curl)
- [x] Composer 2.9.3
- [x] Node 24.12.0 / npm 11.6.2
- [x] MySQL via XAMPP (`C:\xampp\mysql`)
- [x] Git 2.52

---

## PHASE 0 — Foundation & Architecture
- [x] Read & analyze requirement.txt
- [x] Create this PLAN.md tracker
- [ ] Author ARCHITECTURE.md (system design, ERD, module map, permission matrix)
- [ ] Define folder/repo layout (`/backend` Laravel, `/frontend` Next.js, `/docs`)
- [ ] Initialize git repository + .gitignore

## PHASE 1 — Backend Scaffold (Laravel 12)
- [ ] `composer create-project laravel/laravel backend`
- [ ] Install: Sanctum, Razorpay PHP SDK, spatie/laravel-permission, dompdf (payslips)
- [ ] Configure `.env` (MySQL, app, queue=database, mail=log)
- [ ] Base API response envelope (ApiResponse trait/helper)
- [ ] Global exception handler → consistent JSON errors
- [ ] Create database `workforcepro`

## PHASE 2 — Multi-Tenancy Core
- [ ] `company_id` strategy + `BelongsToCompany` global scope trait
- [ ] `TenantScope` middleware (auto-scope by authenticated user's company)
- [ ] Super-admin bypass logic
- [ ] Companies table + Company ID generator (unique slug/code)
- [ ] Branches, Departments, Designations (with GPS + radius on branch)

## PHASE 3 — Auth & OTP
- [ ] Users table (polymorphic-ish: super_admin / company users)
- [ ] OTP table (code, channel, expiry, attempts, cooldown)
- [ ] OTP login flow: Company ID + (mobile|email) → OTP (printed in response + logs for dev)
- [ ] Verify OTP → Sanctum token
- [ ] Forgot password via OTP
- [ ] Rate limiting + resend cooldown + expiry
- [ ] Company registration (name, contact, GST, industry, strength, GPS) → auto Company ID
- [ ] **Post-login force check-in gate** (must check in before accessing features)

## PHASE 4 — Roles, Permissions, Subscription Gate
- [ ] Roles: Super Admin, Company Admin, HR Manager, Coordinator, Manager, Employee
- [ ] Permission matrix per module (spatie permissions)
- [ ] Policies for each module
- [ ] Subscription Plans table (all plan feature flags + limits)
- [ ] Subscriptions table (trial/monthly/yearly, status, dates)
- [ ] `ActiveSubscription` middleware (block HRMS when inactive; allow login/plans/billing/payments/status)
- [ ] Feature-flag gate middleware (per-plan module toggles)
- [ ] Employee-limit & branch-limit enforcement

## PHASE 5 — Employee Management
- [ ] Employees table (all fields: code, personal, job, bank, PF, ESIC, salary structure)
- [ ] Documents (Aadhaar, PAN, resume, letters, custom) — storage + meta
- [ ] CRUD APIs + validation + resource transformers + pagination/search/filter/sort
- [ ] Limit validation before create
- [ ] Reporting manager hierarchy

## PHASE 6 — Attendance Module
- [ ] Attendance table (check-in/out, type, lat/lng, distance, status)
- [ ] Geofencing engine (Haversine distance vs branch radius)
- [ ] Attendance types: Office / WFH / Field Visit / Outside
- [ ] Check-in / Check-out APIs
- [ ] Late-coming & early-leaving detection (shift config)
- [ ] Manual attendance + regularization workflow
- [ ] History, monthly view, reports

## PHASE 7 — Leave Module
- [ ] Leave types + balances (accrual config)
- [ ] Apply / approve / reject / cancel
- [ ] Leave calendar + reports

## PHASE 8 — Payroll + Statutory Engines
- [ ] Salary structures (earnings / deductions, configurable components)
- [ ] Payroll generation → approval → locking
- [ ] PF engine (configurable employee/employer %, EPS %, wage ceiling)
- [ ] ESIC engine (configurable %, eligibility limit)
- [ ] Professional Tax (state-based slabs)
- [ ] Payslip generation + PDF (dompdf)
- [ ] Payroll, PF, ESIC, PT reports

## PHASE 9 — Projects, Tasks, Daily Updates, Productivity
- [ ] Projects (client, dates, priority, status, team, coordinators, PM)
- [ ] Tasks (assign/reassign, timeline, hours, attachments, comments, notifications)
- [ ] Daily work updates (Employee → Coordinator → Manager workflow)
- [ ] Productivity metrics (employee + coordinator dashboards)

## PHASE 10 — Announcements, Notifications, Advanced Reports
- [ ] Announcements (company / department / branch scope)
- [ ] Notifications (DB + email/log + push-ready API)
- [ ] **Advanced Reporting Engine** (see dedicated section below)
  - [ ] Reusable report builder: dynamic columns, multi-filter, date ranges, group-by, sort
  - [ ] Export to **Excel (.xlsx)** via maatwebsite/excel
  - [ ] Export to **CSV**
  - [ ] Export to **PDF** via dompdf (branded, paginated)
  - [ ] Server-side aggregation + summary rows/totals
  - [ ] Saved report filters / report presets
  - [ ] Charts data endpoints (for frontend visualizations)
  - [ ] Report types: Employee · Attendance · Leave · Payroll · PF · ESIC · PT · Productivity · Subscription/Revenue
  - [ ] Frontend: report viewer with filters, charts, and Export (Excel/CSV/PDF) buttons

## PHASE 11 — Payments & Billing (Razorpay)
- [ ] Create order → verify signature → activate subscription → store payment
- [ ] Plans listing, billing history, invoices
- [ ] Webhooks (optional)

## PHASE 12 — Super Admin APIs
- [ ] Dashboard, companies, plans, payments, revenue & subscription reports, status control

## PHASE 13 — Frontend Scaffold (Next.js 15 + TS + Tailwind)
- [ ] `create-next-app` (App Router, TS, Tailwind)
- [ ] Premium design system (theme tokens, dark mode, typography, shadcn-style components)
- [ ] Axios API client + auth/token handling + tenant context
- [ ] Auth pages (OTP login, register company, forgot password)
- [ ] App shell: sidebar, topbar, role-based menus, analytics cards, responsive tables

## PHASE 14 — Frontend Modules (wire to APIs)
- [ ] Super Admin panel
- [ ] Company Admin panel (dashboard, employees, attendance, leave, payroll, PF, ESIC, projects, tasks, daily updates, productivity, billing, settings)
- [ ] Employee portal (profile, attendance, leave, tasks, daily updates, payslips, documents, announcements)
- [ ] Post-login check-in gate UI
- [ ] Subscription-inactive lockout UI

## PHASE 15 — QA, Docs, Deployment
- [ ] Seeders + demo data (super admin, demo company, plans, employees)
- [ ] API documentation (collection / OpenAPI)
- [ ] Feature tests for critical flows
- [ ] Deployment guide (shared hosting + VPS)
- [ ] README + run instructions

---

## Running Status Log
- 2026-06-13 — Phase 0 started. Toolchain verified. PLAN.md + ARCHITECTURE.md created.
- 2026-06-13 — Laravel 12.62 scaffolded; packages installed (sanctum, spatie/permission, razorpay, maatwebsite/excel, dompdf). `.env` configured (MySQL `workforcepro`, Razorpay test keys stored).
- 2026-06-13 — **Schema complete**: 25+ migrations run clean (companies, users, branches, departments, designations, otps, plans, subscriptions, payments, employees, salary, documents, shifts, attendances, leave, statutory, payroll, projects, tasks, daily_updates, announcements, notifications, device_tokens, report_presets).
- 2026-06-13 — **Foundation**: ApiResponse envelope, TenantContext, CompanyScope + BelongsToCompany trait, JSON exception handler.
- 2026-06-13 — **Middleware**: tenant context, active-subscription gate, feature gate, post-login check-in gate. Aliases registered.
- 2026-06-13 — **All 34 models** built + lint-clean.
- 2026-06-13 — **Auth TESTED end-to-end**: OTP request (dev OTP in response/logs) → verify → Sanctum token → `/auth/me` returns company + subscription + feature flags + permission matrix. Resend cooldown verified. Super-admin platform-code login wired.
- 2026-06-13 — **Roles/permissions** seeded (6 roles, 19 modules × 6 abilities). Plans seeded (Starter/Growth/Enterprise). Demo company (`DEMO12345`) with branch GPS, departments, designations, manager + 3 employees, active Growth subscription.
- 2026-06-13 — **Billing/Razorpay**: plans, subscription status, create-order, signature verify + activate — wired & lint-clean.
- 2026-06-13 — **Employee module TESTED**: CRUD + search/filter/sort/paginate, API resources, plan employee-limit enforcement, optional portal-login provisioning, tenant isolation verified (admin sees only own company).
- 2026-06-13 — **Attendance module TESTED**: geofenced check-in/out (Haversine), inside→office (0 m), 105 km→outside, declared WFH/field, duplicate-check-in block, today-status, history, manual entry, regularization request/approve. `requires_checkin` gate verified true→false.
- 2026-06-13 — **Leave TESTED** (apply 2 days → approve, balances, calendar). **Settings/statutory/announcements/documents** built (branches/depts/designations/shifts CRUD, PF/ESIC/PT config, announcements feed, document upload).
- 2026-06-13 — **Payroll engine TESTED**: gross 40000 → Basic 20000 → PF 1800 (ceiling cap correct), ESIC 0 (above eligibility), PT 200 (slab), Net 38000. Generate→approve→lock, **payslip PDF** (valid). Statutory rates fully configurable.
- 2026-06-13 — **Projects/Tasks/Daily Updates/Productivity TESTED**: project+task created, daily update workflow (Employee→Coordinator→Manager), productivity metrics aggregated.
- 2026-06-13 — **Advanced Reports TESTED**: 7 report types, JSON run + **Excel/CSV/PDF export** verified (valid xlsx PK + PDF).
- 2026-06-13 — **Super Admin TESTED**: dashboard (companies/subs/revenue/plan-distribution), companies list+status control, plans CRUD, revenue & subscription reports.
- 2026-06-13 — **123 API routes** load clean; all PHP lint-clean. **BACKEND COMPLETE.**
- 2026-06-13 — **Docs**: README.md, API_DOCS.md, DEPLOYMENT.md (shared hosting + VPS).
- 2026-06-13 — **Frontend COMPLETE**: Next.js 16 + React 19 + Tailwind v4. Premium design system (brand theme, glass, gradient mesh, UI kit). Token auth + axios interceptors + tenant-aware AuthProvider. Pages: OTP login, company register, post-login check-in (GPS), role-aware dashboards, employees, attendance (check-in/out), leave, payroll + payslip PDF download, projects, tasks, daily updates, advanced reports (Excel/CSV/PDF export), billing (Razorpay checkout), announcements, settings (branches/depts/designations/PF/ESIC), profile, and Super Admin (dashboard/companies/plans/payments). Role + feature + subscription + check-in gating in the app shell.
- 2026-06-13 — **VERIFIED**: `next build` passes — **24 routes**, TypeScript clean, 0 errors. Backend 123 APIs live. All frontend routes return 200. **PRODUCT COMPLETE.**

### Demo credentials (dev)
- Super Admin: company code `PLATFORM`, identifier `superadmin@workforcepro.test`
- Company Admin: company code `DEMO12345`, identifier `admin@acme.test`
- Manager: `DEMO12345` / `manager@acme.test` · Employees: `amit@acme.test`, `sneha@acme.test`, `rahul@acme.test`
- OTP is returned in the API response (`dev_otp`) and written to `storage/logs/laravel.log`.
