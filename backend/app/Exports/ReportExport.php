<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

/**
 * Generic exporter that renders any ReportDefinition's columns + rows (+ summary)
 * to Excel (.xlsx) or CSV via maatwebsite/excel.
 */
class ReportExport implements FromArray, WithHeadings, WithTitle, WithStyles, ShouldAutoSize
{
    public function __construct(
        protected string $title,
        protected array $columns,   // key => label
        protected array $rows,      // list of assoc rows
        protected array $summary = [],
    ) {}

    public function title(): string
    {
        return substr($this->title, 0, 31); // sheet name limit
    }

    public function headings(): array
    {
        return array_values($this->columns);
    }

    public function array(): array
    {
        $keys = array_keys($this->columns);
        $out = [];

        foreach ($this->rows as $row) {
            $out[] = array_map(fn ($k) => $row[$k] ?? '', $keys);
        }

        if (! empty($this->summary)) {
            $out[] = array_map(fn ($k) => $this->summary[$k] ?? '', $keys);
        }

        return $out;
    }

    public function styles(Worksheet $sheet)
    {
        return [
            1 => ['font' => ['bold' => true]],
        ];
    }
}
