<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;

class CompanyPushSetting extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'provider', 'project_id', 'service_account_json',
        'server_key', 'notify_new_lead', 'notify_approvals', 'is_active',
    ];

    protected $casts = [
        'service_account_json' => 'encrypted',
        'server_key'           => 'encrypted',
        'notify_new_lead'      => 'boolean',
        'notify_approvals'     => 'boolean',
        'is_active'            => 'boolean',
    ];

    protected $hidden = ['service_account_json', 'server_key'];
}
