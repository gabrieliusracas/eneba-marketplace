<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;

class MarketplaceSettingsController extends Controller
{
    public function __invoke(): JsonResponse
    {
        return response()->json(['data' => [
            'cart' => [
                'max_offers' => config('marketplace.cart.max_offers'),
                'max_keys_per_offer' => config('marketplace.cart.max_keys_per_offer'),
            ],
            'checkout' => [
                'max_total_minor' => config('marketplace.checkout.max_total_minor'),
                'currency_code' => 'EUR',
            ],
            'catalog' => [
                'default_per_page' => config('marketplace.catalog.default_per_page'),
                'max_per_page' => config('marketplace.catalog.max_per_page'),
                'max_page' => config('marketplace.catalog.max_page'),
                'max_search_length' => config('marketplace.catalog.max_search_length'),
            ],
            'order_history' => [
                'default_per_page' => config('marketplace.order_history.default_per_page'),
                'max_per_page' => config('marketplace.order_history.max_per_page'),
                'max_page' => config('marketplace.order_history.max_page'),
            ],
            'registration' => [
                'min_password_length' => config('marketplace.registration.min_password_length'),
            ],
        ]]);
    }
}
