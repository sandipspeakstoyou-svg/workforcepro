# WorkForcePro — API Reference (v1)

Base URL: `http://127.0.0.1:8000/api/v1`

## Conventions
- **Auth:** `Authorization: Bearer <token>` (Laravel Sanctum). Send `Accept: application/json`.
- **Response envelope:**
  ```json
  { "success": true, "message": "OK", "data": {...}, "meta": {...}, "errors": {...} }
  ```
- **Pagination:** list endpoints accept `?per_page=`, return `meta.{current_page,total,last_page,...}`.
- **Query:** `?search=`, `?filter[field]=value`, `?sort=-created_at`. Date ranges: `?from=&to=` or `?month=YYYY-MM`.
- **Status codes:** 401 unauthenticated · 402 subscription inactive · 403 forbidden/feature-not-in-plan · 422 validation · 423 check-in required · 429 rate limited.

---

## Auth (public)
| Method | Endpoint | Body |
|---|---|---|
| POST | `/auth/register` | name, contact_person, mobile, email, address?, gst_number?, industry?, employee_strength?, latitude?, longitude? |
| POST | `/auth/request-otp` | company_code, identifier (email\|mobile), purpose? |
| POST | `/auth/verify-otp` | identifier, code, device_name? → **token** |
| POST | `/auth/forgot-password` | company_code, identifier |

> Dev mode returns `dev_otp` in the response and logs it. Super Admin uses company_code `PLATFORM`.

## Auth (token)
| GET | `/auth/me` | current user + company + subscription + features + permissions + `requires_checkin` |
| POST | `/auth/logout` | revoke current token |

## Billing & Subscription (reachable without active subscription)
| GET | `/plans`, `/plans/{id}` | available plans |
| GET | `/subscription`, `/subscription/status` | current subscription + limits + features |
| GET | `/billing/payments` | payment history |
| POST | `/billing/payments/order` | plan_id, billing_cycle → Razorpay order |
| POST | `/billing/payments/verify` | razorpay_order_id, razorpay_payment_id, razorpay_signature → activates subscription |

---

## HRMS modules (require active subscription)

### Employees `employees.*`
`GET /employees` · `POST /employees` · `GET|PUT|DELETE /employees/{id}` — plan employee-limit enforced on create. `create_login:true` provisions a portal user.

### Attendance `feature:attendance`
`POST /attendance/check-in` · `POST /attendance/check-out` (body: latitude, longitude, type?) · `GET /attendance/today` · `GET /attendance/me` · `POST /attendance/regularization` · `GET /attendance` (admin) · `POST /attendance/manual` · `POST /attendance/{id}/regularization`.
Geofencing classifies each punch as office / work_from_home / field_visit / outside vs the branch radius.

### Leave `feature:leave` (check-in gated)
`GET /leave/types` (+CRUD) · `GET /leave` · `GET /leave/me` · `GET /leave/balances` · `POST /leave/apply` · `GET /leave/calendar` · `POST /leave/{id}/approve|reject|cancel`.

### Payroll `feature:payroll`
`GET|POST /employees/{id}/salary` (salary structure + components) · `GET /payroll` · `POST /payroll/generate` (year, month) · `GET /payroll/{id}` · `POST /payroll/{id}/approve|lock` · `GET /payroll/my-payslips` · `GET /payroll-items/{id}/payslip` (PDF).
Statutory engine: PF (employee/employer/EPS %, wage ceiling), ESIC (eligibility limit), PT (state slabs) — all configurable.

### Settings & Org
`apiResource` for `branches`, `departments`, `designations`, `shifts`. Statutory: `GET|PUT /settings/pf`, `GET|PUT /settings/esic`, `apiResource /settings/pt-slabs`.

### Announcements & Documents
`apiResource /announcements` + `GET /announcements/feed`. `GET|POST /employees/{id}/documents`, `DELETE /documents/{id}` (multipart upload).

### Projects / Tasks / Daily Updates / Productivity `feature:projects` (check-in gated)
`apiResource /projects` (with members) · `apiResource /tasks` + `POST /tasks/{id}/reassign` + `GET /tasks/{id}/timeline` + `GET|POST /tasks/{id}/comments`.
`POST /daily-updates` · `GET /daily-updates/mine` · `GET /daily-updates` · `POST /daily-updates/{id}/coordinator-review` · `POST /daily-updates/{id}/manager-approve`.
`GET /productivity/employee` · `GET /productivity/team`.

### Advanced Reports `reports.*`
`GET /reports` (available + filter metadata) · `GET /reports/{key}/run` (JSON + summary) · `GET /reports/{key}/export/{format}` where format ∈ `xlsx|csv|pdf`.
Report keys: `employees, attendance, leave, payroll, pf, esic, pt`.

---

## Super Admin (`/admin`, role:super_admin)
| GET | `/admin/dashboard` | companies, subscriptions, revenue, plan distribution |
| GET | `/admin/companies`, `/admin/companies/{id}` | tenants |
| POST | `/admin/companies/{id}/status` | active\|suspended\|inactive |
| `apiResource` | `/admin/plans` | manage plans |
| GET | `/admin/payments` | all platform payments |
| GET | `/admin/reports/revenue`, `/admin/reports/subscriptions` | platform reports |

---

_123 endpoints total. Run `php artisan route:list --path=api` for the authoritative list._
