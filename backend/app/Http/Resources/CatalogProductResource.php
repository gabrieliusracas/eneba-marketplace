<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CatalogProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'platform' => $this->platform,
            'region' => $this->region,
            'image_url' => $this->image_url,
            'lowest_price_minor' => $this->lowest_price_minor === null ? null : (int) $this->lowest_price_minor,
            'currency_code' => 'EUR',
        ];
    }
}
