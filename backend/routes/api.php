<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CartPreviewController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\CheckoutController;
use App\Http\Controllers\HomepageController;
use App\Http\Controllers\MarketplaceSettingsController;
use App\Http\Controllers\OrderHistoryController;
use App\Http\Controllers\ProductDetailsController;
use Illuminate\Support\Facades\Route;

Route::get('/products', CatalogController::class);
Route::get('/products/{product:slug}', ProductDetailsController::class);
Route::get('/homepage', HomepageController::class);
Route::get('/settings', MarketplaceSettingsController::class);
Route::post('/cart/preview', CartPreviewController::class);
Route::post('/checkout', CheckoutController::class)->middleware('auth:sanctum');
Route::get('/user', [AuthController::class, 'user'])->middleware('auth:sanctum');

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/orders', [OrderHistoryController::class, 'index']);
    Route::get('/orders/{order}', [OrderHistoryController::class, 'show'])->whereNumber('order');
});
