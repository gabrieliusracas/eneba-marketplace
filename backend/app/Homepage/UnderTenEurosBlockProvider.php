<?php

namespace App\Homepage;

use App\Http\Resources\CatalogProductResource;
use App\Models\Product;
use Illuminate\Http\Request;

class UnderTenEurosBlockProvider implements HomepageBlockProvider
{
    public function build(Request $request): array
    {
        $products = Product::query()
            ->withLowestPrice()
            ->where('available_prices.lowest_price_minor', '<', 1000)
            ->orderBy('available_prices.lowest_price_minor')
            ->orderBy('products.id')
            ->limit(config('marketplace.homepage.deals_limit'))->get();

        return [
            'id' => 'under_10_euros',
            'type' => 'product_list',
            'title' => 'Games under €10',
            'items' => CatalogProductResource::collection($products)->resolve($request),
        ];
    }
}
