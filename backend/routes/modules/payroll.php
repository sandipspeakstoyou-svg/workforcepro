<?php

use App\Http\Controllers\Api\PayrollController;
use App\Http\Controllers\Api\SalaryStructureController;
use Illuminate\Support\Facades\Route;

/*
| Payroll routes. Required inside a `feature:payroll` group by api_modules.php.
*/

// Salary structure per employee
Route::get('employees/{employee}/salary', [SalaryStructureController::class, 'show']);
Route::post('employees/{employee}/salary', [SalaryStructureController::class, 'store']);

// Payroll runs
Route::get('payroll', [PayrollController::class, 'index']);
Route::post('payroll/generate', [PayrollController::class, 'generate']);
Route::get('payroll/my-payslips', [PayrollController::class, 'myPayslips']);
Route::get('payroll/{payroll}', [PayrollController::class, 'show']);
Route::post('payroll/{payroll}/approve', [PayrollController::class, 'approve']);
Route::post('payroll/{payroll}/lock', [PayrollController::class, 'lock']);

// Payslip PDF
Route::get('payroll-items/{item}/payslip', [PayrollController::class, 'payslip']);
