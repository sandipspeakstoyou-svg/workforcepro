"use client";

import { Button } from "./Button";

/** Laravel paginator `meta` block shape (from ApiResponse paginated payloads). */
export interface PageMeta {
  current_page?: number;
  last_page?: number;
  per_page?: number;
  from?: number | null;
  to?: number | null;
  total?: number;
}

/**
 * Standard list pagination footer — "Showing x–y of z" + Prev/Next.
 * Renders nothing for single-page result sets so callers can drop it in unconditionally.
 */
export function Pagination({
  meta,
  page,
  onChange,
  className = "",
}: {
  meta: PageMeta | null | undefined;
  page: number;
  onChange: (page: number) => void;
  className?: string;
}) {
  const lastPage = meta?.last_page ?? 1;
  if (!meta || lastPage <= 1) return null;

  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 mt-6 text-sm ${className}`}>
      <span className="text-ink-500">
        Showing {meta.from ?? 0}–{meta.to ?? 0} of {meta.total ?? 0}
      </span>
      <div className="flex items-center gap-2">
        <Button variant="outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Button>
        <span className="px-2 text-ink-500">Page {meta.current_page ?? page} of {lastPage}</span>
        <Button variant="outline" disabled={page >= lastPage} onClick={() => onChange(page + 1)}>Next</Button>
      </div>
    </div>
  );
}
