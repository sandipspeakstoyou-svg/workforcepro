<?php

namespace App\Support\Concerns;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * Shared list-endpoint behaviour: ?search=, ?filter[col]=, ?sort=-col, ?per_page=.
 * Controllers declare $searchable / $filterable / $sortable arrays.
 */
trait HandlesApiQuery
{
    protected function applyApiQuery(Builder $query, Request $request, array $searchable = [], array $filterable = [], array $sortable = []): Builder
    {
        // Search across declared columns.
        if (($term = $request->query('search')) && ! empty($searchable)) {
            $query->where(function ($q) use ($searchable, $term) {
                foreach ($searchable as $col) {
                    $q->orWhere($col, 'like', "%{$term}%");
                }
            });
        }

        // Exact / list filters: ?filter[status]=active&filter[department_id]=3
        $filters = $request->query('filter', []);
        if (is_array($filters)) {
            foreach ($filters as $col => $value) {
                if (! in_array($col, $filterable, true) || $value === '' || $value === null) {
                    continue;
                }
                if (is_array($value)) {
                    $query->whereIn($col, $value);
                } else {
                    $query->where($col, $value);
                }
            }
        }

        // Sorting: ?sort=name or ?sort=-created_at (desc)
        $sort = $request->query('sort');
        if ($sort) {
            $direction = str_starts_with($sort, '-') ? 'desc' : 'asc';
            $column = ltrim($sort, '-');
            if (in_array($column, $sortable, true)) {
                $query->orderBy($column, $direction);
            }
        } else {
            $query->latest();
        }

        return $query;
    }

    protected function perPage(Request $request, int $default = 15, int $max = 100): int
    {
        return min((int) $request->query('per_page', $default), $max);
    }
}
