<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;

class CompanyMailSetting extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'host', 'port', 'username', 'password', 'encryption',
        'from_address', 'from_name', 'notify_emails', 'notify_on_enquiry', 'is_active',
    ];

    protected $casts = [
        'password'          => 'encrypted',
        'port'              => 'integer',
        'notify_on_enquiry' => 'boolean',
        'is_active'         => 'boolean',
    ];

    protected $hidden = ['password'];

    /** Parsed list of recipient emails for lead notifications. */
    public function recipients(): array
    {
        if (! $this->notify_emails) {
            return array_filter([$this->from_address]);
        }
        return array_values(array_filter(array_map('trim', explode(',', $this->notify_emails))));
    }
}
