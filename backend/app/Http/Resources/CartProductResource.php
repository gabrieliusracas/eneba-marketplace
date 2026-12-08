<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CartProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return $this->resource->only(['id', 'slug', 'name', 'image_url', 'platform', 'region']);
    }
}
