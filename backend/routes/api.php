<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\HomepageController;
use App\Http\Controllers\ProductDetailsController;
use Illuminate\Support\Facades\Route;

Route::get('/products', CatalogController::class);
Route::get('/products/{product:slug}', ProductDetailsController::class);
Route::get('/homepage', HomepageController::class);
Route::get('/user', [AuthController::class, 'user'])->middleware('auth:sanctum');
