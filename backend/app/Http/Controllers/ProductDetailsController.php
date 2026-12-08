<?php

namespace App\Http\Controllers;

use App\Http\Resources\ProductDetailsResource;
use App\Models\Offer;
use App\Models\Product;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProductDetailsController extends Controller
{
    public function __invoke(Product $product): ProductDetailsResource
    {
        $product->load([
            'offers' => fn (HasMany $offers) => $offers
                ->where('is_active', true)
                ->with('seller:id,name')
                ->withExists('availableKeys as in_stock'),
        ]);

        $offers = $product->offers;
        $product->setAttribute('lowest_price_minor', $offers->where('in_stock', true)->min('price_minor'));
        $product->setRelation('offers', $offers->sortBy(fn (Offer $offer) => [
            ! $offer->in_stock,
            $offer->in_stock ? $offer->price_minor : null,
            $offer->id,
        ])->values());

        return new ProductDetailsResource($product);
    }
}
