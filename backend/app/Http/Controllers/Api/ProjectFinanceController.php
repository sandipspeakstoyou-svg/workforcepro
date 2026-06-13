<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ProjectPayment;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProjectFinanceController extends Controller
{
    /** Admin, HR, Accounts, Coordinator, Manager can VIEW project finances. */
    protected function canView(Request $request): bool
    {
        return in_array($request->user()->role, ['company_admin', 'hr_manager', 'accounts', 'coordinator', 'manager'], true);
    }

    /** Admin, HR & Accounts can ADD payment phases / EDIT / change status. */
    protected function canEdit(Request $request): bool
    {
        return in_array($request->user()->role, ['company_admin', 'hr_manager', 'accounts'], true);
    }

    /** Finance overview across all projects (totals, received, due, status). */
    public function index(Request $request)
    {
        if (! $this->canView($request)) {
            return ApiResponse::forbidden();
        }

        $projects = Project::with('payments')->get()->map(function (Project $p) {
            $total = (float) $p->payments->sum('amount');
            $received = (float) $p->payments->sum('received_amount');
            return [
                'id'             => $p->id,
                'name'           => $p->name,
                'client_name'    => $p->client_name,
                'status'         => $p->status,
                'contract_value' => $total ?: (float) $p->contract_value,
                'received'       => round($received, 2),
                'due'            => round(max(0, ($total ?: (float) $p->contract_value) - $received), 2),
                'payment_status' => $p->payment_status,
                'phases'         => $p->payments->count(),
            ];
        });

        $totals = [
            'contract_value' => round($projects->sum('contract_value'), 2),
            'received'       => round($projects->sum('received'), 2),
            'due'            => round($projects->sum('due'), 2),
        ];

        return ApiResponse::success(['projects' => $projects, 'totals' => $totals]);
    }

    /** Payment phases for a project. */
    public function payments(Request $request, Project $project)
    {
        if (! $this->canView($request)) {
            return ApiResponse::forbidden();
        }
        return ApiResponse::success([
            'project'  => ['id' => $project->id, 'name' => $project->name, 'payment_status' => $project->payment_status],
            'phases'   => $project->payments()->with('recorder:id,name')->get(),
            'rollup'   => $this->rollup($project),
        ]);
    }

    public function storePayment(Request $request, Project $project)
    {
        if (! $this->canEdit($request)) {
            return ApiResponse::forbidden('Only Admin or HR can record payments.');
        }
        $data = $this->validatePhase($request);

        $phase = $project->payments()->create($this->normalise($data) + ['recorded_by' => $request->user()->id]);
        $this->recompute($project);

        return ApiResponse::created($phase->fresh('recorder:id,name'), 'Payment phase added.');
    }

    public function updatePayment(Request $request, ProjectPayment $payment)
    {
        if (! $this->canEdit($request)) {
            return ApiResponse::forbidden();
        }
        $data = $this->validatePhase($request, true);
        $payment->update($this->normalise(array_merge($payment->only(['amount', 'received_amount']), $data)));
        $this->recompute($payment->project);

        return ApiResponse::success($payment->fresh('recorder:id,name'), 'Payment updated.');
    }

    public function destroyPayment(Request $request, ProjectPayment $payment)
    {
        if (! $this->canEdit($request)) {
            return ApiResponse::forbidden();
        }
        $project = $payment->project;
        $payment->delete();
        $this->recompute($project);

        return ApiResponse::success(null, 'Payment phase removed.');
    }

    // ---- helpers --------------------------------------------------------

    protected function validatePhase(Request $request, bool $partial = false): array
    {
        return $request->validate([
            'title'           => [$partial ? 'sometimes' : 'required', 'string', 'max:255'],
            'amount'          => [$partial ? 'sometimes' : 'required', 'numeric', 'min:0'],
            'received_amount' => ['nullable', 'numeric', 'min:0'],
            'due_date'        => ['nullable', 'date'],
            'note'            => ['nullable', 'string'],
        ]);
    }

    /** Derive phase status + paid_at from amounts. */
    protected function normalise(array $data): array
    {
        $amount = (float) ($data['amount'] ?? 0);
        $received = (float) ($data['received_amount'] ?? 0);

        if ($received <= 0) {
            $data['status'] = 'pending';
            $data['paid_at'] = null;
        } elseif ($received >= $amount && $amount > 0) {
            $data['status'] = 'paid';
            $data['paid_at'] = now();
        } else {
            $data['status'] = 'partial';
            $data['paid_at'] = null;
        }
        return $data;
    }

    protected function rollup(Project $project): array
    {
        $total = (float) $project->payments->sum('amount');
        $received = (float) $project->payments->sum('received_amount');
        $base = $total ?: (float) $project->contract_value;
        return [
            'contract_value' => round($base, 2),
            'received'       => round($received, 2),
            'due'            => round(max(0, $base - $received), 2),
            'payment_status' => $project->payment_status,
        ];
    }

    /** Recompute the project's overall payment status from its phases. */
    protected function recompute(Project $project): void
    {
        $project->load('payments');
        $total = (float) $project->payments->sum('amount');
        $received = (float) $project->payments->sum('received_amount');

        $status = 'pending';
        if ($received > 0) {
            $status = ($total > 0 && $received >= $total) ? 'paid' : 'partial';
        }

        $project->update([
            'contract_value' => $total ?: $project->contract_value,
            'payment_status' => $status,
        ]);
    }
}
