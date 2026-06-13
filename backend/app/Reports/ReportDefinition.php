<?php

namespace App\Reports;

use Illuminate\Http\Request;

/**
 * Base class for an advanced, exportable report.
 * A report declares its columns, builds its rows from filters, and (optionally)
 * a summary/totals row. The same definition powers JSON, Excel, CSV and PDF output.
 */
abstract class ReportDefinition
{
    abstract public function key(): string;

    abstract public function title(): string;

    /** Filter metadata for the UI: [['key'=>..,'label'=>..,'type'=>'date|select|text','options'=>[]], ...]. */
    public function filters(): array
    {
        return [];
    }

    /** Permission ability required to run/export this report. */
    public function permission(): string
    {
        return 'reports.view';
    }

    /** Ordered map of column key => human label. */
    abstract public function columns(): array;

    /** Return an array of associative rows (keys must match columns()). */
    abstract public function rows(Request $request): array;

    /** Optional totals/summary row (keys match columns()). Empty = none. */
    public function summary(array $rows): array
    {
        return [];
    }

    /** Sum a numeric column across rows (helper for summary()). */
    protected function sum(array $rows, string $key): float
    {
        return round(array_sum(array_map(fn ($r) => (float) ($r[$key] ?? 0), $rows)), 2);
    }
}
