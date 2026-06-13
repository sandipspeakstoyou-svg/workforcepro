"use client";

import { useMemo, useState } from "react";
import { api, apiError, downloadFile } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, EmptyState, TableSkeleton } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { BarChart3, FileSpreadsheet, FileText, Play, Download } from "lucide-react";

interface ReportFilter { key: string; label: string; type: string; options?: (string | number)[] }
interface ReportDef { key: string; title: string; filters: ReportFilter[]; columns: Record<string, string> }

export default function ReportsPage() {
  const { error, success } = useToast();
  const { data: reports, loading: loadingReports } = useFetch(async () => (await api.get("/reports")).data.data as ReportDef[], []);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ columns: Record<string, string>; rows: Record<string, unknown>[]; summary: Record<string, unknown>; count: number } | null>(null);
  const [running, setRunning] = useState(false);

  const active = useMemo(() => reports?.find((r) => r.key === activeKey) ?? null, [reports, activeKey]);

  const qs = () => {
    const p = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => { if (v) p.set(k, v); });
    return p.toString();
  };

  const run = async () => {
    if (!active) return;
    setRunning(true);
    try {
      const { data } = await api.get(`/reports/${active.key}/run?${qs()}`);
      setResult(data.data);
    } catch (e) { error(apiError(e)); } finally { setRunning(false); }
  };

  const exportAs = async (fmt: string) => {
    if (!active) return;
    try {
      await downloadFile(`/reports/${active.key}/export/${fmt}?${qs()}`, `${active.key}.${fmt === "excel" ? "xlsx" : fmt}`);
      success(`Exported as ${fmt.toUpperCase()}.`);
    } catch { error("Export failed."); }
  };

  const selectReport = (r: ReportDef) => { setActiveKey(r.key); setFilters({}); setResult(null); };

  return (
    <div>
      <PageHeader title="Advanced Reports" subtitle="Filter, preview and export reports to Excel, CSV or PDF." />

      <div className="grid lg:grid-cols-[260px_minmax(0,1fr)] gap-6">
        <Card className="h-fit">
          <div className="p-4 border-b border-[var(--border)]"><p className="font-semibold text-ink-800">Report Types</p></div>
          <div className="p-2">
            {loadingReports ? (
              <div className="p-3 space-y-2">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="shimmer h-9 rounded-lg" />)}</div>
            ) : (
              (reports ?? []).map((r) => (
                <button key={r.key} onClick={() => selectReport(r)} className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition ${activeKey === r.key ? "bg-brand-50 text-brand-700" : "text-ink-600 hover:bg-ink-50"}`}>
                  {r.title}
                </button>
              ))
            )}
          </div>
        </Card>

        <div className="min-w-0">
          {!active ? (
            <Card><EmptyState icon={<BarChart3 size={24} />} title="Select a report" subtitle="Choose a report type to configure filters and export." /></Card>
          ) : (
            <>
              <Card className="p-5 mb-5">
                <div className="flex flex-wrap items-end gap-3">
                  {active.filters.map((f) => (
                    <div key={f.key} className="min-w-[150px]">
                      <Field label={f.label}>
                        {f.type === "select" ? (
                          <Select value={filters[f.key] ?? ""} onChange={(e) => setFilters((s) => ({ ...s, [f.key]: e.target.value }))}>
                            <option value="">All</option>
                            {(f.options ?? []).map((o) => <option key={String(o)} value={String(o)}>{String(o)}</option>)}
                          </Select>
                        ) : (
                          <Input type={f.type === "date" ? "date" : "text"} value={filters[f.key] ?? ""} onChange={(e) => setFilters((s) => ({ ...s, [f.key]: e.target.value }))} />
                        )}
                      </Field>
                    </div>
                  ))}
                  <Button onClick={run} loading={running}><Play size={16} /> Run</Button>
                  <div className="flex gap-2 ml-auto">
                    <Button variant="outline" onClick={() => exportAs("xlsx")}><FileSpreadsheet size={16} /> Excel</Button>
                    <Button variant="outline" onClick={() => exportAs("csv")}><Download size={16} /> CSV</Button>
                    <Button variant="outline" onClick={() => exportAs("pdf")}><FileText size={16} /> PDF</Button>
                  </div>
                </div>
              </Card>

              <Card>
                {running ? <TableSkeleton cols={5} /> : !result ? (
                  <EmptyState icon={<Play size={24} />} title="Run the report" subtitle="Apply filters and click Run to preview results." />
                ) : result.rows.length === 0 ? (
                  <EmptyState icon={<BarChart3 size={24} />} title="No data" subtitle="No records matched your filters." />
                ) : (
                  <div className="overflow-x-auto">
                    <div className="px-5 py-3 border-b border-[var(--border)] text-sm text-ink-500">{result.count} records</div>
                    <table className="w-full text-sm">
                      <thead><tr className="text-left text-ink-500 border-b border-[var(--border)]">
                        {Object.values(result.columns).map((label) => <th key={label} className="px-5 py-3 font-medium whitespace-nowrap">{label}</th>)}
                      </tr></thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {result.rows.map((row, i) => (
                          <tr key={i} className="hover:bg-ink-50/60">
                            {Object.keys(result.columns).map((k) => <td key={k} className="px-5 py-3 text-ink-700 whitespace-nowrap">{String(row[k] ?? "")}</td>)}
                          </tr>
                        ))}
                        {result.summary && Object.keys(result.summary).length > 0 && (
                          <tr className="bg-ink-50 font-semibold border-t-2 border-brand-200">
                            {Object.keys(result.columns).map((k) => <td key={k} className="px-5 py-3 text-ink-900 whitespace-nowrap">{String(result.summary[k] ?? "")}</td>)}
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
