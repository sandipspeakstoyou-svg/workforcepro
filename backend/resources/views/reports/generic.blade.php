<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
    * { font-family: DejaVu Sans, sans-serif; }
    body { font-size: 10px; color: #1f2937; }
    .header { border-bottom: 2px solid #4f46e5; padding-bottom: 8px; margin-bottom: 12px; }
    .header h1 { font-size: 15px; margin: 0; color: #4f46e5; }
    .muted { color: #6b7280; font-size: 9px; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #4f46e5; color: #fff; text-align: left; padding: 6px; font-size: 9px; }
    td { padding: 5px 6px; border-bottom: 1px solid #eef2f7; }
    tr.summary td { font-weight: bold; background: #f3f4f6; border-top: 2px solid #4f46e5; }
    .footer { margin-top: 14px; text-align: center; color: #9ca3af; font-size: 8px; }
</style>
</head>
<body>
    <div class="header">
        <h1>{{ $title }}</h1>
        <div class="muted">{{ $company->name ?? '' }} · Generated {{ now()->format('d M Y H:i') }} · {{ count($rows) }} records</div>
    </div>

    <table>
        <thead>
            <tr>@foreach($columns as $label)<th>{{ $label }}</th>@endforeach</tr>
        </thead>
        <tbody>
            @foreach($rows as $row)
            <tr>@foreach(array_keys($columns) as $key)<td>{{ $row[$key] ?? '' }}</td>@endforeach</tr>
            @endforeach
            @if(!empty($summary))
            <tr class="summary">@foreach(array_keys($columns) as $key)<td>{{ $summary[$key] ?? '' }}</td>@endforeach</tr>
            @endif
        </tbody>
    </table>

    <div class="footer">WorkForcePro — Confidential</div>
</body>
</html>
