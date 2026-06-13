<?php

namespace App\Services;

use App\Models\Branch;

/**
 * Geofencing utilities. Flutter sends latitude/longitude; we compute the
 * distance to the branch and classify the attendance location.
 */
class GeoService
{
    /** Haversine distance in METERS between two coordinates. */
    public static function distanceMeters(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $earthRadius = 6371000; // meters

        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);

        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        return $earthRadius * $c;
    }

    /**
     * Classify a punch against a branch geofence.
     * Returns ['distance' => int meters|null, 'type' => office|outside, 'inside' => bool].
     * Caller may override type for WFH / field visit when the employee declares it.
     */
    public static function classify(?Branch $branch, ?float $lat, ?float $lng, ?string $declaredType = null): array
    {
        // Declared remote types are trusted as-is (still record coordinates).
        if (in_array($declaredType, ['work_from_home', 'field_visit'], true)) {
            $distance = null;
            if ($branch && $branch->latitude && $branch->longitude && $lat !== null && $lng !== null) {
                $distance = (int) round(self::distanceMeters($lat, $lng, (float) $branch->latitude, (float) $branch->longitude));
            }
            return ['distance' => $distance, 'type' => $declaredType, 'inside' => false];
        }

        if (! $branch || ! $branch->latitude || ! $branch->longitude || $lat === null || $lng === null) {
            return ['distance' => null, 'type' => $declaredType ?? 'outside', 'inside' => false];
        }

        $distance = (int) round(self::distanceMeters($lat, $lng, (float) $branch->latitude, (float) $branch->longitude));
        $inside = $distance <= ($branch->attendance_radius ?? 150);

        return [
            'distance' => $distance,
            'type'     => $inside ? 'office' : 'outside',
            'inside'   => $inside,
        ];
    }
}
