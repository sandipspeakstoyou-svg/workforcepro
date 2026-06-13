<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;

class IdCardTemplate extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'name', 'orientation', 'primary_color', 'secondary_color',
        'text_color', 'show_photo', 'show_qr', 'show_logo', 'fields', 'footer_note', 'is_default',
    ];

    protected $casts = [
        'show_photo' => 'boolean',
        'show_qr'    => 'boolean',
        'show_logo'  => 'boolean',
        'is_default' => 'boolean',
        'fields'     => 'array',
    ];

    /** Employee fields that can be printed on the card. */
    public const AVAILABLE_FIELDS = [
        'employee_code', 'designation', 'department', 'branch',
        'mobile', 'email', 'blood_group', 'joining_date',
        'emergency_contact', 'address',
    ];

    public static function defaultFields(): array
    {
        return ['employee_code', 'designation', 'department', 'mobile', 'email', 'blood_group'];
    }
}
