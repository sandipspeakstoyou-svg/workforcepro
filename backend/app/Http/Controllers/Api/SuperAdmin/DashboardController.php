<?php

namespace App\Http\Controllers\Api\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\Payment;
use App\Models\Subscription;
use App\Support\ApiResponse;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index()
    {
        $totalCompanies   = Company::count();
        $activeCompanies  = Company::where('status', 'active')->count();
        $activeSubs       = Subscription::where('status', 'active')->count();
        $trialSubs        = Subscription::where('status', 'active')->where('billing_cycle', 'trial')->count();

        $totalRevenue     = Payment::where('status', 'paid')->sum('amount');
        $thisMonthRevenue = Payment::where('status', 'paid')
            ->whereYear('paid_at', now()->year)->whereMonth('paid_at', now()->month)
            ->sum('amount');

        $revenueByMonth = Payment::where('status', 'paid')
            ->where('paid_at', '>=', now()->subMonths(11)->startOfMonth())
            ->select(DB::raw("DATE_FORMAT(paid_at, '%Y-%m') as month"), DB::raw('SUM(amount) as total'))
            ->groupBy('month')->orderBy('month')->get();

        $planDistribution = Subscription::where('status', 'active')
            ->select('plan_id', DB::raw('COUNT(*) as count'))
            ->with('plan:id,name')
            ->groupBy('plan_id')->get()
            ->map(fn ($s) => ['plan' => $s->plan->name ?? 'Unknown', 'count' => $s->count]);

        return ApiResponse::success([
            'companies' => ['total' => $totalCompanies, 'active' => $activeCompanies],
            'subscriptions' => ['active' => $activeSubs, 'trial' => $trialSubs],
            'revenue' => [
                'total' => round((float) $totalRevenue, 2),
                'this_month' => round((float) $thisMonthRevenue, 2),
                'by_month' => $revenueByMonth,
            ],
            'plan_distribution' => $planDistribution,
            'recent_companies' => Company::latest()->take(5)->get(['id', 'name', 'company_code', 'status', 'created_at']),
        ]);
    }
}
