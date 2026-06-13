<?php

namespace App\Http\Controllers\Api;

use App\Exports\ReportExport;
use App\Http\Controllers\Controller;
use App\Reports\ReportRegistry;
use App\Support\ApiResponse;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;

class ReportController extends Controller
{
    public function __construct(protected ReportRegistry $registry) {}

    /** List available reports + their filter metadata (for the UI). */
    public function index(Request $request)
    {
        $reports = array_map(fn ($r) => [
            'key'     => $r->key(),
            'title'   => $r->title(),
            'filters' => $r->filters(),
            'columns' => $r->columns(),
        ], array_filter($this->registry->all(), fn ($r) => $request->user()->can($r->permission()) || $request->user()->can('reports.view')));

        return ApiResponse::success(array_values($reports), 'Available reports.');
    }

    /** Run a report and return JSON (columns + rows + summary). */
    public function run(Request $request, string $key)
    {
        $report = $this->registry->get($key);
        if (! $report) {
            return ApiResponse::notFound('Unknown report.');
        }
        if (! $request->user()->can($report->permission()) && ! $request->user()->can('reports.view')) {
            return ApiResponse::forbidden();
        }

        $rows = $report->rows($request);

        return ApiResponse::success([
            'key'     => $report->key(),
            'title'   => $report->title(),
            'columns' => $report->columns(),
            'rows'    => $rows,
            'summary' => $report->summary($rows),
            'count'   => count($rows),
        ], 'Report generated.');
    }

    /** Export a report as xlsx | csv | pdf. */
    public function export(Request $request, string $key, string $format)
    {
        $report = $this->registry->get($key);
        if (! $report) {
            return ApiResponse::notFound('Unknown report.');
        }
        if (! $request->user()->can($report->permission()) && ! $request->user()->can('reports.export')) {
            return ApiResponse::forbidden();
        }

        $rows = $report->rows($request);
        $summary = $report->summary($rows);
        $filename = $report->key() . '-' . now()->format('Ymd-His');

        return match (strtolower($format)) {
            'xlsx', 'excel' => Excel::download(
                new ReportExport($report->title(), $report->columns(), $rows, $summary),
                "{$filename}.xlsx"
            ),
            'csv' => Excel::download(
                new ReportExport($report->title(), $report->columns(), $rows, $summary),
                "{$filename}.csv",
                \Maatwebsite\Excel\Excel::CSV
            ),
            'pdf' => Pdf::loadView('reports.generic', [
                'title'   => $report->title(),
                'columns' => $report->columns(),
                'rows'    => $rows,
                'summary' => $summary,
                'company' => $request->user()->company,
            ])->setPaper('a4', 'landscape')->download("{$filename}.pdf"),
            default => ApiResponse::error('Unsupported format. Use xlsx, csv or pdf.', 422),
        };
    }
}
