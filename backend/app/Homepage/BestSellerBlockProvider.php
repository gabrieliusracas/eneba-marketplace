<?php

namespace App\Homepage;

use App\Http\Resources\CatalogProductResource;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Http\Request;

class BestSellerBlockProvider implements HomepageBlockProvider
{
    public function build(Request $request): array
    {
        $sales = OrderItem::query()
            ->join('digital_keys', 'digital_keys.id', '=', 'order_items.digital_key_id')
            ->join('offers', 'offers.id', '=', 'digital_keys.offer_id')
            ->selectRaw('offers.product_id, count(*) as units_sold')
            ->groupBy('offers.product_id');

        $products = Product::query()
            ->withLowestPrice()
            ->joinSub($sales, 'sales', 'sales.product_id', '=', 'products.id')
            ->whereNotNull('available_prices.lowest_price_minor')
            ->orderByDesc('sales.units_sold')
            ->orderBy('products.id')
            ->limit(config('marketplace.homepage.best_sellers_limit'))->get();

        return [
            'id' => 'best_sellers',
            'type' => 'product_list',
            'title' => 'Best sellers',
            'view_all' => ['label' => 'Browse all games', 'target_url' => '/catalog'],
            'items' => CatalogProductResource::collection($products)->resolve($request),
        ];
    }
}
