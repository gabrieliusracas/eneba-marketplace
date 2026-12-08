<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CartPreviewResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'currency_code' => 'EUR',
            'can_checkout' => $this->resource['can_checkout'],
            'checkout_blocked_reason' => $this->resource['checkout_blocked_reason'],
            'max_total_minor' => $this->resource['max_total_minor'],
            'total_minor' => $this->resource['total_minor'],
            'items' => $this->resource['items'],
        ];
    }
}
