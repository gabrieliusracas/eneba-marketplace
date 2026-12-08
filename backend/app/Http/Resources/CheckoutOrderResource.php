<?php

namespace App\Http\Resources;

use App\Models\OrderItem;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CheckoutOrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'created_at' => $this->created_at->toISOString(),
            'currency_code' => $this->currency_code,
            'total_minor' => $this->total_minor,
            'items' => $this->items->map(fn (OrderItem $item) => [
                'offer_id' => $item->digitalKey->offer_id,
                'unit_price_minor' => $item->unit_price_minor,
                'code' => $item->digitalKey->code,
                'product' => new CartProductResource($item->digitalKey->offer->product),
            ]),
        ];
    }
}
