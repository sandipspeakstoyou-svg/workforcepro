<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\EmployeeResource;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

/**
 * Self-service profile for ALL employees (any role). Lets a user edit their
 * own personal details — but NOT HR-controlled fields (code, designation,
 * department, salary, status, statutory flags).
 */
class ProfileController extends Controller
{
    public function show(Request $request)
    {
        $user = $request->user();
        $employee = $user->employee;

        return ApiResponse::success([
            'user' => [
                'id' => $user->id, 'name' => $user->name, 'email' => $user->email,
                'mobile' => $user->mobile, 'role' => $user->role,
            ],
            'employee' => $employee ? new EmployeeResource($employee->load(['branch', 'department', 'designation'])) : null,
        ]);
    }

    public function update(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'name'    => ['sometimes', 'required', 'string', 'max:255'],
            'mobile'  => ['nullable', 'string', 'max:20'],
            // Employee personal fields (self-editable)
            'first_name' => ['sometimes', 'required', 'string', 'max:255'],
            'last_name'  => ['nullable', 'string', 'max:255'],
            'gender'     => ['nullable', Rule::in(['male', 'female', 'other'])],
            'dob'        => ['nullable', 'date'],
            'blood_group' => ['nullable', 'string', 'max:8'],
            'address'    => ['nullable', 'string'],
            'emergency_contact_name'     => ['nullable', 'string', 'max:255'],
            'emergency_contact_mobile'   => ['nullable', 'string', 'max:20'],
            'emergency_contact_relation' => ['nullable', 'string', 'max:100'],
            'bank_name'           => ['nullable', 'string', 'max:255'],
            'bank_account_number' => ['nullable', 'string', 'max:30'],
            'bank_ifsc'           => ['nullable', 'string', 'max:20'],
            'pan_number'          => ['nullable', 'string', 'max:20'],
            'aadhaar_number'      => ['nullable', 'string', 'max:20'],
        ]);

        // Update the user account name/mobile.
        $user->fill(array_filter([
            'name'   => $data['name'] ?? null,
            'mobile' => $data['mobile'] ?? null,
        ], fn ($v) => $v !== null))->save();

        // Update the linked employee profile (self-editable fields only).
        $employee = $user->employee;
        if ($employee) {
            $employeeFields = collect($data)->only([
                'first_name', 'last_name', 'gender', 'dob', 'blood_group', 'mobile', 'address',
                'emergency_contact_name', 'emergency_contact_mobile', 'emergency_contact_relation',
                'bank_name', 'bank_account_number', 'bank_ifsc', 'pan_number', 'aadhaar_number',
            ])->toArray();
            $employee->update($employeeFields);
        }

        return ApiResponse::success($this->show($request)->getData(true)['data'] ?? null, 'Profile updated.');
    }

    public function uploadPhoto(Request $request)
    {
        $request->validate(['photo' => ['required', 'image', 'max:3072']]);
        $employee = $request->user()->employee;
        if (! $employee) {
            return ApiResponse::error('No employee profile linked to your account.', 422);
        }

        if ($employee->photo) {
            Storage::disk('public')->delete($employee->photo);
        }
        $path = $request->file('photo')->store("employees/{$employee->company_id}/photos", 'public');
        $employee->update(['photo' => $path]);

        return ApiResponse::success([
            'photo' => $path,
            'photo_url' => Storage::disk('public')->url($path),
        ], 'Photo updated.');
    }
}
