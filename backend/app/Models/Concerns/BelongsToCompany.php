<?php

namespace App\Models\Concerns;

use App\Models\Company;
use App\Models\Scopes\CompanyScope;
use App\Support\TenantContext;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Apply to every tenant-owned model. Adds:
 *  - a global CompanyScope so reads are auto-filtered by company
 *  - auto-fill of company_id on create from the current tenant context
 *  - a company() relationship
 */
trait BelongsToCompany
{
    public static function bootBelongsToCompany(): void
    {
        static::addGlobalScope(new CompanyScope());

        static::creating(function ($model) {
            if (empty($model->company_id)) {
                $companyId = TenantContext::companyId();
                if ($companyId !== null) {
                    $model->company_id = $companyId;
                }
            }
        });
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    /** Query helper to bypass tenant scoping (e.g. super admin reports). */
    public function scopeForCompany($query, int $companyId)
    {
        return $query->withoutGlobalScope(CompanyScope::class)
            ->where($this->getTable() . '.company_id', $companyId);
    }
}
