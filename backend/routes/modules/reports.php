<?php

use App\Http\Controllers\Api\ReportController;
use Illuminate\Support\Facades\Route;

/*
| Advanced reporting routes. Required inside the subscribed group.
*/

Route::get('reports', [ReportController::class, 'index']);
Route::get('reports/{key}/run', [ReportController::class, 'run']);
Route::get('reports/{key}/export/{format}', [ReportController::class, 'export']);
