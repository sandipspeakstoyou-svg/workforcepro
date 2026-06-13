<?php

namespace App\Http\Controllers\Api\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Subscription;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PaymentReportController extends Controller
{
    use HandlesApiQuery;

    /** All platform payments. */
    public function payments(Request $request)
    {
        $query = Payment::with(['company:id,name,company_code', 'plan:id,name']);

        if ($request->filled('status')) $query->where('status', $request->input('status'));
        if ($request->filled('from'))   $query->whereDate('created_at', '>=', $request->input('from'));
        if ($request->filled('to'))     $query->whereDate('created_at', '<=', $request->input('to'));

        return ApiResponse::success($query->latest()->paginate($this->perPage($request)), 'Payments.');
    }

    /** Revenue report grouped by month. */
    public function revenue(Request $request)
    {
        $rows = Payment::where('status', 'paid')
            ->when($request->filled('year'), fn ($q) => $q->whereYear('paid_at', $request->input('year')))
            ->select(
                DB::raw("DATE_FORMAT(paid_at, '%Y-%m') as period"),
                DB::raw('COUNT(*) as payments'),
                DB::raw('SUM(amount) as revenue')
            )
            ->groupBy('period')->orderBy('period')->get();

        return ApiResponse::success([
            'total_revenue' => round((float) Payment::where('status', 'paid')->sum('amount'), 2),
            'by_period'     => $rows,
        ], 'Revenue report.');
    }

    /** Subscription report — counts by status and plan. */
    public function subscriptions(Request $request)
    {
        $byStatus = Subscription::select('status', DB::raw('COUNT(*) as count'))
            ->groupBy('status')->get();

        $byPlan = Subscription::where('status', 'active')
            ->select('plan_id', DB::raw('COUNT(*) as count'))
            ->with('plan:id,name,monthly_price,yearly_price')
            ->groupBy('plan_id')->get()
            ->map(fn ($s) => [
                'plan'  => $s->plan->name ?? 'Unknown',
                'count' => $s->count,
            ]);

        $expiringSoon = Subscription::where('status', 'active')
            ->whereNotNull('ends_at')
            ->whereBetween('ends_at', [now(), now()->addDays(7)])
            ->with('company:id,name,company_code')
            ->get();

        return ApiResponse::success([
            'by_status'     => $byStatus,
            'by_plan'       => $byPlan,
            'expiring_soon' => $expiringSoon,
        ], 'Subscription report.');
    }
}
