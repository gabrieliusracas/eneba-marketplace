<?php

namespace App\Http\Controllers;

use App\Http\Requests\CartPreviewRequest;
use App\Http\Resources\CartPreviewResource;
use App\Http\Resources\CartProductResource;
use App\Models\Offer;

class CartPreviewController extends Controller
{
    public function __invoke(CartPreviewRequest $request): CartPreviewResource
    {
        $items = $request->validated('items');
        $offers = Offer::query()->where('is_active', true)
            ->whereKey(array_column($items, 'offer_id'))
            ->with(['product:id,slug,name,image_url,platform,region', 'seller:id,name'])
            ->withCount('availableKeys')
            ->get()->keyBy('id');

        $lines = [];
        $total = 0;
        $hasUnavailableLines = false;

        foreach ($items as $item) {
            $offer = $offers->get($item['offer_id']);
            $quantity = $item['quantity'];
            $available = $offer?->available_keys_count ?? 0;
            $price = $available > 0 ? $offer->price_minor : null;
            $status = match (true) {
                $available === 0 => 'unavailable',
                $available < $quantity => 'insufficient_stock',
                default => 'available',
            };
            $hasUnavailableLines = $hasUnavailableLines || $status !== 'available';
            $lineTotal = $status === 'available' && $price <= intdiv(PHP_INT_MAX, $quantity)
                ? $price * $quantity
                : null;

            $total = $total !== null && $lineTotal !== null && $lineTotal <= PHP_INT_MAX - $total
                ? $total + $lineTotal
                : null;

            $lines[] = [
                'offer_id' => $item['offer_id'],
                'quantity' => $quantity,
                'product' => $offer ? new CartProductResource($offer->product) : null,
                'seller' => $offer?->seller->only('name'),
                'unit_price_minor' => $price,
                'available_quantity' => $available,
                'line_total_minor' => $lineTotal,
                'status' => $status,
            ];
        }

        $maxTotal = config('marketplace.checkout.max_total_minor');
        $blockedReason = match (true) {
            $hasUnavailableLines => 'cart_changed',
            $total === null || $total > $maxTotal => 'total_limit_exceeded',
            default => null,
        };

        return new CartPreviewResource([
            'can_checkout' => $blockedReason === null,
            'checkout_blocked_reason' => $blockedReason,
            'max_total_minor' => $maxTotal,
            'total_minor' => $total,
            'items' => $lines,
        ]);
    }
}
