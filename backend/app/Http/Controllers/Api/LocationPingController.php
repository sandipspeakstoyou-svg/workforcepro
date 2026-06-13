<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\LocationPing;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LocationPingController extends Controller
{
    /** Roles allowed to view other people's location trails. */
    protected array $managerRoles = ['company_admin', 'hr_manager', 'coordinator', 'manager', 'team_lead'];

    protected function canManage(Request $request): bool
    {
        return in_array($request->user()->role, $this->managerRoles, true);
    }

    /** Employee posts their own GPS fix (called every ~5 min while "On Duty"). */
    public function store(Request $request)
    {
        $employee = $request->user()->employee;
        if (! $employee) {
            return ApiResponse::error('No employee profile linked to this account.', 422);
        }

        $data = $request->validate([
            'latitude'    => ['required', 'numeric', 'between:-90,90'],
            'longitude'   => ['required', 'numeric', 'between:-180,180'],
            'accuracy'    => ['nullable', 'numeric', 'min:0'],
            'battery'     => ['nullable', 'integer', 'between:0,100'],
            'address'     => ['nullable', 'string', 'max:255'],
            'recorded_at' => ['nullable', 'date'],
        ]);

        $ping = LocationPing::create([
            'company_id'  => $employee->company_id,
            'employee_id' => $employee->id,
            'latitude'    => $data['latitude'],
            'longitude'   => $data['longitude'],
            'accuracy'    => $data['accuracy'] ?? null,
            'battery'     => $data['battery'] ?? null,
            'address'     => $data['address'] ?? null,
            'recorded_at' => $data['recorded_at'] ?? now(),
        ]);

        return ApiResponse::created(['id' => $ping->id, 'recorded_at' => $ping->recorded_at], 'Location recorded.');
    }

    /** The signed-in employee's own trail for a given day (defaults to today). */
    public function mine(Request $request)
    {
        $employee = $request->user()->employee;
        if (! $employee) {
            return ApiResponse::success($this->emptyTrail(), 'No employee profile.');
        }
        return ApiResponse::success($this->buildTrail($employee, $request->query('date')), 'Your trail.');
    }

    /** A manager views any employee's trail for a given day. */
    public function trail(Request $request)
    {
        if (! $this->canManage($request)) {
            return ApiResponse::forbidden('Only managers can view team locations.');
        }

        $data = $request->validate([
            'employee_id' => ['required', Rule::exists('employees', 'id')->where('company_id', $request->user()->company_id)],
            'date'        => ['nullable', 'date'],
        ]);

        $employee = Employee::findOrFail($data['employee_id']);
        return ApiResponse::success($this->buildTrail($employee, $data['date'] ?? null), 'Team member trail.');
    }

    /** Latest known position of every employee tracked today — the live board. */
    public function live(Request $request)
    {
        if (! $this->canManage($request)) {
            return ApiResponse::forbidden('Only managers can view team locations.');
        }

        $today = now()->toDateString();

        // Latest ping per employee for today.
        $rows = LocationPing::with('employee:id,first_name,last_name,employee_code')
            ->whereDate('recorded_at', $today)
            ->orderByDesc('recorded_at')
            ->get()
            ->unique('employee_id')
            ->values()
            ->map(fn (LocationPing $p) => [
                'employee_id' => $p->employee_id,
                'name'        => trim(($p->employee->first_name ?? '') . ' ' . ($p->employee->last_name ?? '')) ?: 'Employee',
                'code'        => $p->employee->employee_code ?? null,
                'latitude'    => (float) $p->latitude,
                'longitude'   => (float) $p->longitude,
                'accuracy'    => $p->accuracy,
                'recorded_at' => $p->recorded_at,
                'maps_url'    => "https://www.google.com/maps?q={$p->latitude},{$p->longitude}",
            ]);

        return ApiResponse::success($rows, 'Live field board.');
    }

    /** Build an ordered trail + distance + a Google Maps route URL for an employee/day. */
    protected function buildTrail(Employee $employee, ?string $date): array
    {
        $date = $date ? \Illuminate\Support\Carbon::parse($date)->toDateString() : now()->toDateString();

        $pings = LocationPing::where('employee_id', $employee->id)
            ->whereDate('recorded_at', $date)
            ->orderBy('recorded_at')
            ->get();

        $points = [];
        $distance = 0.0;
        $prev = null;
        foreach ($pings as $i => $p) {
            $lat = (float) $p->latitude;
            $lng = (float) $p->longitude;
            if ($prev) {
                $distance += $this->haversine($prev[0], $prev[1], $lat, $lng);
            }
            $prev = [$lat, $lng];
            $points[] = [
                'seq'         => $i + 1,
                'latitude'    => $lat,
                'longitude'   => $lng,
                'accuracy'    => $p->accuracy,
                'battery'     => $p->battery,
                'address'     => $p->address,
                'recorded_at' => $p->recorded_at,
                'maps_url'    => "https://www.google.com/maps?q={$lat},{$lng}",
            ];
        }

        // Google Maps directions URL through the day's waypoints (no API key needed).
        $routeUrl = null;
        if (count($points) >= 2) {
            $coords = array_map(fn ($pt) => "{$pt['latitude']},{$pt['longitude']}", $points);
            $routeUrl = 'https://www.google.com/maps/dir/' . implode('/', array_slice($coords, 0, 25));
        }

        return [
            'employee' => [
                'id'   => $employee->id,
                'name' => trim(($employee->first_name ?? '') . ' ' . ($employee->last_name ?? '')) ?: 'Employee',
                'code' => $employee->employee_code ?? null,
            ],
            'date'         => $date,
            'points'       => $points,
            'count'        => count($points),
            'distance_km'  => round($distance, 2),
            'route_url'    => $routeUrl,
        ];
    }

    protected function emptyTrail(): array
    {
        return ['employee' => null, 'date' => now()->toDateString(), 'points' => [], 'count' => 0, 'distance_km' => 0, 'route_url' => null];
    }

    /** Great-circle distance between two lat/lng points, in kilometres. */
    protected function haversine(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $r = 6371; // km
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);
        $a = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;
        return $r * 2 * atan2(sqrt($a), sqrt(1 - $a));
    }
}
