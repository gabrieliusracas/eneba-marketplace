<?php

use App\Http\Controllers\AuthController;
use App\Http\Middleware\EnsureGuest;
use Illuminate\Support\Facades\Route;

Route::middleware(EnsureGuest::class)->group(function (): void {
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:registration');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');
});
Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth:web');

Route::get('/', function () {
    return view('welcome');
});
