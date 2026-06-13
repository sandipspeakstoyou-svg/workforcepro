<?php

namespace App\Models\Scopes;

use App\Support\TenantContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;

/**
 * Global scope that restricts queries to the current tenant (company).
 * Super Admin (no company context) bypasses the scope and sees all data.
 */
class CompanyScope implements Scope
{
    public function apply(Builder $builder, Model $model): void
    {
        $companyId = TenantContext::companyId();

        // No tenant resolved (e.g. super admin or console) → no restriction.
        if ($companyId === null) {
            return;
        }

        $builder->where($model->getTable() . '.company_id', $companyId);
    }
}
