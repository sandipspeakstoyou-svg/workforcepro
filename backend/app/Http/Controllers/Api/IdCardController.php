<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\IdCardTemplate;
use App\Services\QrService;
use App\Support\ApiResponse;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class IdCardController extends Controller
{
    public function __construct(protected QrService $qr) {}

    /** Can the user generate this employee's card? (own card, or HR/admin). */
    protected function authorizeCard(Request $request, Employee $employee): bool
    {
        $user = $request->user();
        if ($user->employee && $user->employee->id === $employee->id) {
            return true; // own card
        }
        return $user->can('employees.view');
    }

    protected function template(int $companyId): IdCardTemplate
    {
        return IdCardTemplate::firstOrCreate(
            ['company_id' => $companyId],
            ['fields' => IdCardTemplate::defaultFields()]
        );
    }

    /** Build the human-readable QR payload (all key details). */
    protected function qrPayload(Employee $employee): string
    {
        $company = $employee->company;
        $lines = [
            'WorkForcePro ID Card',
            'Name: ' . $employee->full_name,
            'Code: ' . $employee->employee_code,
            'Company: ' . ($company->name ?? ''),
            'Designation: ' . ($employee->designation->name ?? ''),
            'Department: ' . ($employee->department->name ?? ''),
            'Mobile: ' . ($employee->mobile ?? ''),
            'Blood Group: ' . ($employee->blood_group ?? '-'),
            'Verify: ' . rtrim(config('app.url'), '/') . '/verify/' . $employee->company_id . '-' . $employee->id,
        ];
        return implode("\n", array_filter($lines));
    }

    protected function cardData(Employee $employee, IdCardTemplate $template, string $orientation): array
    {
        $employee->loadMissing('company', 'department', 'designation', 'branch');
        $company = $employee->company;

        $fieldValues = [
            'employee_code'     => $employee->employee_code,
            'designation'       => $employee->designation->name ?? null,
            'department'        => $employee->department->name ?? null,
            'branch'            => $employee->branch->name ?? null,
            'mobile'            => $employee->mobile,
            'email'             => $employee->email,
            'blood_group'       => $employee->blood_group,
            'joining_date'      => $employee->joining_date?->toDateString(),
            'emergency_contact' => $employee->emergency_contact_mobile,
            'address'           => $employee->address,
        ];

        $fields = [];
        foreach (($template->fields ?: IdCardTemplate::defaultFields()) as $key) {
            if (! empty($fieldValues[$key])) {
                $fields[] = ['label' => ucwords(str_replace('_', ' ', $key)), 'value' => $fieldValues[$key]];
            }
        }

        return [
            'orientation' => $orientation,
            'template'    => $template,
            'company'     => [
                'name'     => $company->name ?? '',
                'logo_url' => $company->logo ? Storage::disk('public')->url($company->logo) : null,
                'logo_path' => $company->logo ? Storage::disk('public')->path($company->logo) : null,
            ],
            'employee' => [
                'id'        => $employee->id,
                'name'      => $employee->full_name,
                'code'      => $employee->employee_code,
                'photo_url' => $employee->photo ? Storage::disk('public')->url($employee->photo) : null,
                'photo_path' => $employee->photo ? Storage::disk('public')->path($employee->photo) : null,
            ],
            'fields' => $fields,
            'qr'     => $this->qr->svgDataUri($this->qrPayload($employee), 200),
        ];
    }

    /** Digital card data (for the in-app preview). */
    public function show(Request $request, Employee $employee)
    {
        if (! $this->authorizeCard($request, $employee)) {
            return ApiResponse::forbidden();
        }
        $orientation = $request->query('orientation');
        $template = $this->template($employee->company_id);
        $orientation = in_array($orientation, ['portrait', 'landscape'], true) ? $orientation : $template->orientation;

        return ApiResponse::success($this->cardData($employee, $template, $orientation));
    }

    /** Printable PDF (CR80 card size, portrait or landscape). */
    public function pdf(Request $request, Employee $employee)
    {
        if (! $this->authorizeCard($request, $employee)) {
            return ApiResponse::forbidden();
        }
        $request->validate(['orientation' => ['nullable', Rule::in(['portrait', 'landscape'])]]);

        $template = $this->template($employee->company_id);
        $orientation = $request->query('orientation', $template->orientation);
        $orientation = in_array($orientation, ['portrait', 'landscape'], true) ? $orientation : 'portrait';

        $card = $this->cardData($employee, $template, $orientation);

        // CR80 card: 85.6mm x 54mm → points (1mm ≈ 2.83465pt)
        $long = 242.6; $short = 153.0;
        $paper = $orientation === 'landscape' ? [0, 0, $long, $short] : [0, 0, $short, $long];

        $pdf = Pdf::loadView('idcards.card', ['card' => $card])->setPaper($paper);
        $name = 'id-card-' . $employee->employee_code . '-' . $orientation . '.pdf';

        return $pdf->download($name);
    }
}
