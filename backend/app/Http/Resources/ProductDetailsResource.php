<?php

namespace App\Http\Resources;

use App\Models\Offer;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductDetailsResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $offers = $this->offers->map(fn (Offer $offer) => [
            'id' => $offer->id,
            'seller' => [
                'id' => $offer->seller->id,
                'name' => $offer->seller->name,
            ],
            'price_minor' => $offer->in_stock ? $offer->price_minor : null,
            'currency_code' => $offer->currency_code,
            'in_stock' => $offer->in_stock,
        ]);

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'description' => $this->description,
            'platform' => $this->platform,
            'region' => $this->region,
            'image_url' => $this->image_url,
            'activation_instructions' => $this->activation_instructions,
            'lowest_price_minor' => $this->lowest_price_minor,
            'currency_code' => 'EUR',
            'offers' => $offers,
        ];
    }
}
