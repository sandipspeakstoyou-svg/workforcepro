# WorkForcePro — Multi-Tenant SaaS HRMS

Production-ready, API-first HRMS combining HR, Attendance (GPS/geofenced), Leave, Payroll (PF/ESIC/PT), Projects & Tasks, Daily Updates, Productivity, and Subscription Billing — built for many companies on a single platform.

- **Backend:** Laravel 12 · MySQL · Sanctum (OTP auth) · Razorpay · spatie/permission · maatwebsite/excel · dompdf
- **Frontend:** Next.js 15 · TypeScript · Tailwind CSS
- **Mobile-ready:** every feature is exposed via REST APIs for the upcoming Flutter app.

See [PLAN.md](PLAN.md) for the build status tracker and [ARCHITECTURE.md](ARCHITECTURE.md) for the system design.

---

## Repository layout
```
WorkForcePro/
├── backend/     Laravel 12 REST API (multi-tenant)
├── frontend/    Next.js 15 admin panel + employee portal
├── ARCHITECTURE.md
├── PLAN.md
├── API_DOCS.md
└── DEPLOYMENT.md
```

---

## Quick start (local)

### Prerequisites
PHP 8.2+, Composer, Node 18+, MySQL/MariaDB.

### Backend
```bash
cd backend
composer install
cp .env.example .env          # already configured for local in this repo
php artisan key:generate      # only if APP_KEY is empty
# create the database 'workforcepro' in MySQL, then:
php artisan migrate:fresh --seed
php artisan storage:link
php artisan serve              # http://127.0.0.1:8000
```

The seeder creates roles/permissions, three plans, a Super Admin, and a fully-populated demo company.

### Frontend
```bash
cd frontend
npm install
npm run dev                   # http://localhost:3000
```
Set `NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1` in `frontend/.env.local`.

---

## Demo credentials (dev — OTP is returned in the API response & written to `storage/logs/laravel.log`)

| Role | Company ID | Identifier |
|------|-----------|-----------|
| Super Admin | `PLATFORM` | `superadmin@workforcepro.test` |
| Company Admin | `DEMO12345` | `admin@acme.test` |
| Manager | `DEMO12345` | `manager@acme.test` |
| Employee | `DEMO12345` | `amit@acme.test` |

**Login flow:** `POST /auth/request-otp` with `company_code` + `identifier` → read `dev_otp` from the response → `POST /auth/verify-otp` → use the returned Bearer token.

---

## Key business rules
- **Multi-tenant isolation:** every tenant table has `company_id`; a global Eloquent scope filters all reads automatically. Super Admin is unscoped.
- **Subscription gate:** without an active subscription only login, plans, billing, payments and subscription-status are reachable (HTTP 402 otherwise).
- **Feature gates:** each plan toggles modules (payroll, pf, esic, projects, …); gated routes return 403 when not in the plan.
- **Post-login check-in:** employees must check in (attendance) before accessing leave / projects / tasks / daily-update features (HTTP 423 `requires_checkin` otherwise). Admins are exempt.
- **Configurable statutory rates:** PF/ESIC/PT percentages, ceilings and slabs are per-company settings — never hardcoded.

See [API_DOCS.md](API_DOCS.md) for the full endpoint reference and [DEPLOYMENT.md](DEPLOYMENT.md) for shared-hosting / VPS deployment.
