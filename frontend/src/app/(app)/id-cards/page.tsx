"use client";

import { useState } from "react";
import { api, apiError, downloadFile } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, EmptyState, TableSkeleton, Avatar } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { IdCard, Printer, Download, Search } from "lucide-react";

type Orientation = "portrait" | "landscape";

interface EmployeeRow {
  id: number;
  full_name: string;
  employee_code: string;
  department?: { name: string } | null;
  designation?: { name: string } | null;
  photo?: string | null;
}

interface Meta {
  from?: number;
  to?: number;
  total?: number;
  last_page?: number;
}

interface CardTemplate {
  primary_color: string;
  secondary_color: string;
  text_color: string;
  show_photo: boolean;
  show_qr: boolean;
  show_logo: boolean;
  footer_note: string | null;
}

interface CardCompany {
  name: string;
  logo_url: string | null;
}

interface CardEmployee {
  id: number;
  name: string;
  code: string;
  photo_url: string | null;
}

interface CardField {
  label: string;
  value: string;
}

interface CardData {
  orientation: Orientation;
  template: CardTemplate;
  company: CardCompany;
  employee: CardEmployee;
  fields: CardField[];
  qr: string | null;
}

export default function IdCardsPage() {
  const { can } = useAuth();
  const { error } = useToast();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [activeId, setActiveId] = useState<number | null>(null);

  const { data, loading } = useFetch(
    async () =>
      (
        await api.get(
          `/employees?search=${encodeURIComponent(search)}&page=${page}&per_page=10`
        )
      ).data,
    [search, page]
  );

  if (!can("employees.view")) {
    return (
      <div>
        <PageHeader title="ID Cards" subtitle="Generate digital and printable employee ID cards." />
        <Card>
          <EmptyState
            icon={<IdCard size={24} />}
            title="Access restricted"
            subtitle="You don't have permission to view employee ID cards. Contact your administrator for access."
          />
        </Card>
      </div>
    );
  }

  const employees: EmployeeRow[] = data?.data ?? [];
  const meta: Meta | undefined = data?.meta;

  return (
    <div>
      <PageHeader title="ID Cards" subtitle="Generate digital and printable employee ID cards." />

      <Card>
        <div className="p-4 border-b border-[var(--border)]">
          <div className="relative max-w-xs">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search employees…"
              className="pl-10"
            />
          </div>
        </div>

        {loading ? (
          <TableSkeleton cols={4} />
        ) : employees.length === 0 ? (
          <EmptyState
            icon={<IdCard size={24} />}
            title="No employees found"
            subtitle="Add employees to generate their ID cards."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-500 border-b border-[var(--border)]">
                  <th className="px-5 py-3 font-medium">Employee</th>
                  <th className="px-5 py-3 font-medium">Code</th>
                  <th className="px-5 py-3 font-medium">Department</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {employees.map((e) => (
                  <tr key={e.id} className="hover:bg-ink-50/60">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={e.full_name} src={e.photo} size={36} />
                        <div>
                          <p className="font-medium text-ink-900">{e.full_name}</p>
                          <p className="text-xs text-ink-500">{e.designation?.name ?? "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono text-ink-600">{e.employee_code}</td>
                    <td className="px-5 py-3 text-ink-600">{e.department?.name ?? "—"}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end">
                        <Button variant="outline" onClick={() => setActiveId(e.id)}>
                          <IdCard size={14} /> Generate Card
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta && (meta.last_page ?? 1) > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-[var(--border)] text-sm">
            <span className="text-ink-500">
              Showing {meta.from}–{meta.to} of {meta.total}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button
                variant="outline"
                disabled={page >= (meta.last_page ?? 1)}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      <CardPreviewModal employeeId={activeId} onClose={() => setActiveId(null)} onError={error} />
    </div>
  );
}

function CardPreviewModal({
  employeeId,
  onClose,
  onError,
}: {
  employeeId: number | null;
  onClose: () => void;
  onError: (m: string) => void;
}) {
  const open = employeeId !== null;
  const [orientation, setOrientation] = useState<Orientation>("portrait");
  const [downloading, setDownloading] = useState(false);

  const { data, loading } = useFetch(async () => {
    if (employeeId === null) return null;
    return (
      await api.get(`/id-cards/${employeeId}?orientation=${orientation}`)
    ).data;
  }, [employeeId, orientation]);

  const card: CardData | undefined = data?.data;

  const download = async () => {
    if (!card) return;
    setDownloading(true);
    try {
      await downloadFile(
        `/id-cards/${card.employee.id}/pdf?orientation=${orientation}`,
        `id-card-${card.employee.code}-${orientation}.pdf`
      );
    } catch (e) {
      onError(apiError(e));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="ID Card Preview" size="lg">
      {/* Print stylesheet: only the card prints. */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #id-card-print, #id-card-print * { visibility: visible !important; }
          #id-card-print {
            position: fixed; left: 0; top: 0; margin: 0;
          }
        }
      `}</style>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex rounded-lg border border-[var(--border)] p-1">
          {(["portrait", "landscape"] as const).map((o) => (
            <button
              key={o}
              onClick={() => setOrientation(o)}
              className={
                "rounded-md px-4 py-1.5 text-sm font-medium capitalize transition " +
                (orientation === o ? "bg-brand-500 text-white" : "text-ink-600 hover:bg-ink-50")
              }
            >
              {o}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" disabled={!card} onClick={() => window.print()}>
            <Printer size={14} /> Print
          </Button>
          <Button loading={downloading} disabled={!card} onClick={download}>
            <Download size={14} /> Download PDF
          </Button>
        </div>
      </div>

      <div className="flex justify-center rounded-xl bg-ink-50/60 p-6">
        {loading || !card ? (
          <div className="shimmer h-80 w-80 rounded-2xl" />
        ) : (
          <IdCardPreview card={card} orientation={orientation} />
        )}
      </div>
    </Modal>
  );
}

function IdCardPreview({ card, orientation }: { card: CardData; orientation: Orientation }) {
  const { template, company, employee, fields, qr } = card;
  const isPortrait = orientation === "portrait";

  return (
    <div
      id="id-card-print"
      className="overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-md"
      style={{ width: isPortrait ? 320 : 480, color: template.text_color }}
    >
      {/* Header band */}
      <div
        className="flex items-center gap-3 px-4 py-3"
        style={{ backgroundColor: template.primary_color, color: "#fff" }}
      >
        {template.show_logo && company.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={company.logo_url}
            alt={company.name}
            className="h-9 w-auto max-w-[120px] object-contain"
          />
        ) : (
          <span className="text-base font-semibold tracking-tight">{company.name}</span>
        )}
      </div>

      {/* Body */}
      <div
        className={
          isPortrait ? "flex flex-col items-center px-5 py-5 text-center" : "flex items-center gap-5 px-5 py-5"
        }
      >
        {template.show_photo && (
          <div className={isPortrait ? "mb-3" : "shrink-0"}>
            {employee.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={employee.photo_url}
                alt={employee.name}
                className="h-24 w-24 rounded-xl border border-ink-200 object-cover"
              />
            ) : (
              <div className="grid h-24 w-24 place-items-center rounded-xl border border-dashed border-ink-300 bg-ink-100 text-xs text-ink-400">
                No Photo
              </div>
            )}
          </div>
        )}

        <div className={isPortrait ? "w-full" : "min-w-0 flex-1"}>
          <p className="text-lg font-bold tracking-tight" style={{ color: template.primary_color }}>
            {employee.name}
          </p>
          <p className="font-mono text-xs" style={{ color: template.secondary_color }}>
            {employee.code}
          </p>

          <div className={"mt-3 space-y-1.5 text-sm " + (isPortrait ? "text-left" : "")}>
            {fields.map((f, i) => (
              <div key={i} className="flex justify-between gap-3">
                <span className="text-xs font-medium uppercase tracking-wide opacity-60">{f.label}</span>
                <span className="text-right font-medium">{f.value}</span>
              </div>
            ))}
          </div>
        </div>

        {template.show_qr && qr && (
          <div className={isPortrait ? "mt-4" : "shrink-0"}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="QR code" className="h-24 w-24 rounded-lg bg-white object-contain" />
          </div>
        )}
      </div>

      {/* Footer band */}
      {template.footer_note && (
        <div
          className="px-4 py-2 text-center text-xs"
          style={{ backgroundColor: template.secondary_color, color: "#fff" }}
        >
          {template.footer_note}
        </div>
      )}
    </div>
  );
}
