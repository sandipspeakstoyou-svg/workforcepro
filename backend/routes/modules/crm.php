<?php

use App\Http\Controllers\Api\EnquiryController;
use Illuminate\Support\Facades\Route;

/*
| CRM (enquiries + leads). Permission-gated via crm.* inside the controller.
| Required inside the subscribed group by api_modules.php.
*/

Route::get('crm/pipeline', [EnquiryController::class, 'pipeline']);
Route::get('crm/enquiries', [EnquiryController::class, 'index']);
Route::post('crm/enquiries', [EnquiryController::class, 'store']);
Route::get('crm/enquiries/{enquiry}', [EnquiryController::class, 'show']);
Route::delete('crm/enquiries/{enquiry}', [EnquiryController::class, 'destroy']);
Route::post('crm/enquiries/{enquiry}/convert', [EnquiryController::class, 'convert']);
Route::post('crm/enquiries/{enquiry}/status', [EnquiryController::class, 'updateStatus']);
Route::post('crm/enquiries/{enquiry}/assign', [EnquiryController::class, 'assign']);
Route::post('crm/enquiries/{enquiry}/activities', [EnquiryController::class, 'addActivity']);
