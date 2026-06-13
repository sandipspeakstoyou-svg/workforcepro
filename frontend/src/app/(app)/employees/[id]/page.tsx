"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api, API_URL } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useFetch } from "@/lib/hooks";
import { PageLoader, Avatar, EmptyState } from "@/components/ui/Misc";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { ArrowLeft, IdCard, FileText, Mail, Phone, Briefcase, Wallet, ShieldCheck } from "lucide-react";
import { formatDate } from "@/lib/utils";

type Rec = Record<string, unknown>;
const photoUrl = (p?: string | null) => (p ? `${API_URL.replace("/api/v1", "")}/storage/${p}` : null);

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { can } = useAuth();

  const empQ = useFetch(async () => (await api.get(`/employees/${id}`)).data.data as Rec, [id]);
  const docsQ = useFetch(async () => {
    try { return (await api.get(`/employees/${id}/documents`)).data.data as Rec[]; } catch { return []; }
  }, [id]);
  const salaryQ = useFetch(async () => {
    if (!can("payroll.view")) return null;
    try { return (await api.get(`/employees/${id}/salary`)).data.data as Rec | null; } catch { return null; }
  }, [id]);

  if (empQ.loading) return <PageLoader />;
  const e = empQ.data;
  if (!e) return <EmptyState icon={<Briefcase size={24} />} title="Employee not found" />;

  const emergency = (e.emergency_contact as Rec) ?? {};
  const bank = (e.bank as Rec) ?? {};
  const pf = (e.pf as Rec) ?? {};
  const esic = (e.esic as Rec) ?? {};
  const docs = docsQ.data ?? [];
  const salary = salaryQ.data;

  return (
    <div>
      <button onClick={() => router.push("/employees")} className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-800 mb-4">
        <ArrowLeft size={16} /> Back to Employees
      </button>

      {/* Header */}
      <Card className="p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <Avatar name={e.full_name as string} src={photoUrl(e.photo as string)} size={84} />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-ink-900">{e.full_name as string}</h1>
              <StatusBadge value={e.status as string} />
            </div>
            <p className="text-ink-500 mt-1">
              {(e.designation as Rec)?.name as string ?? "—"}{(e.department as Rec)?.name ? ` · ${(e.department as Rec).name}` : ""}
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-sm text-ink-600">
              <span className="font-mono">{e.employee_code as string}</span>
              {e.email ? <span className="inline-flex items-center gap-1"><Mail size={14} /> {e.email as string}</span> : null}
              {e.mobile ? <span className="inline-flex items-center gap-1"><Phone size={14} /> {e.mobile as string}</span> : null}
            </div>
          </div>
          <div className="flex gap-2">
            <Link href="/id-cards" className="btn-outline"><IdCard size={16} /> ID Card</Link>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Personal" />
          <div className="p-5 grid grid-cols-2 gap-y-3 text-sm">
            <Detail label="Gender" value={e.gender as string} />
            <Detail label="Date of Birth" value={formatDate(e.dob as string)} />
            <Detail label="Blood Group" value={(e.blood_group as string) ?? "—"} />
            <Detail label="Address" value={(e.address as string) ?? "—"} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Employment" />
          <div className="p-5 grid grid-cols-2 gap-y-3 text-sm">
            <Detail label="Department" value={(e.department as Rec)?.name as string ?? "—"} />
            <Detail label="Designation" value={(e.designation as Rec)?.name as string ?? "—"} />
            <Detail label="Branch" value={(e.branch as Rec)?.name as string ?? "—"} />
            <Detail label="Employment Type" value={(e.employment_type as string)?.replace(/_/g, " ") ?? "—"} />
            <Detail label="Joining Date" value={formatDate(e.joining_date as string)} />
            <Detail label="Reporting Manager" value={(e.reporting_manager as Rec)?.name as string ?? "—"} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Emergency Contact" />
          <div className="p-5 grid grid-cols-2 gap-y-3 text-sm">
            <Detail label="Name" value={(emergency.name as string) ?? "—"} />
            <Detail label="Mobile" value={(emergency.mobile as string) ?? "—"} />
            <Detail label="Relation" value={(emergency.relation as string) ?? "—"} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Bank & Statutory" />
          <div className="p-5 grid grid-cols-2 gap-y-3 text-sm">
            <Detail label="Bank" value={(bank.bank_name as string) ?? "—"} />
            <Detail label="Account No." value={(bank.account_number as string) ?? "—"} />
            <Detail label="IFSC" value={(bank.ifsc as string) ?? "—"} />
            <Detail label="PAN" value={(e.pan_number as string) ?? "—"} />
            <Detail label="PF / UAN" value={pf.applicable ? ((pf.uan as string) || "Applicable") : "—"} />
            <Detail label="ESIC" value={esic.applicable ? ((esic.number as string) || "Applicable") : "—"} />
          </div>
        </Card>

        {can("payroll.view") && (
          <Card className="lg:col-span-1">
            <CardHeader title="Salary Structure" action={<Wallet size={18} className="text-ink-400" />} />
            <div className="p-5 text-sm">
              {salary ? (
                <>
                  <div className="grid grid-cols-2 gap-y-2 mb-3">
                    <Detail label="CTC (annual)" value={salary.ctc ? `₹${Number(salary.ctc).toLocaleString("en-IN")}` : "—"} />
                    <Detail label="Gross / month" value={salary.gross_monthly ? `₹${Number(salary.gross_monthly).toLocaleString("en-IN")}` : "—"} />
                  </div>
                  <div className="space-y-1.5">
                    {((salary.components as Rec[]) ?? []).map((c, i) => (
                      <div key={i} className="flex justify-between border-t border-[var(--border)] pt-1.5">
                        <span className="text-ink-600">{c.name as string} <span className="text-ink-400">({c.type as string})</span></span>
                        <span className="font-medium">{String(c.value)}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-ink-400">No salary structure defined yet.</p>
              )}
            </div>
          </Card>
        )}

        <Card className={can("payroll.view") ? "lg:col-span-1" : "lg:col-span-2"}>
          <CardHeader title="Documents" action={<FileText size={18} className="text-ink-400" />} />
          <div className="p-5">
            {docs.length === 0 ? (
              <p className="text-sm text-ink-400">No documents uploaded.</p>
            ) : (
              <div className="space-y-2">
                {docs.map((d) => (
                  <div key={d.id as number} className="flex items-center justify-between text-sm border-b border-[var(--border)] pb-2">
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={15} className="text-brand-500" />
                      <span className="text-ink-700">{d.title as string}</span>
                      <span className="text-xs text-ink-400">({(d.type as string)?.replace(/_/g, " ")})</span>
                    </div>
                    {d.file_path ? (
                      <a href={`${API_URL.replace("/api/v1", "")}/storage/${d.file_path}`} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline text-xs">Open</a>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-xs text-ink-400">{label}</p>
      <p className="text-ink-800 font-medium capitalize">{value || "—"}</p>
    </div>
  );
}
