<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'slug', 'description', 'platform', 'region', 'image_url', 'activation_instructions'])]
class Product extends Model
{
    public function scopeWithLowestPrice(Builder $products): Builder
    {
        $availablePrices = Offer::query()
            ->where('is_active', true)
            ->whereHas('availableKeys')
            ->selectRaw('product_id, min(price_minor) as lowest_price_minor')
            ->groupBy('product_id');

        return $products
            ->leftJoinSub($availablePrices, 'available_prices', 'available_prices.product_id', '=', 'products.id')
            ->addSelect('products.*', 'available_prices.lowest_price_minor');
    }

    public function offers(): HasMany
    {
        return $this->hasMany(Offer::class);
    }
}
