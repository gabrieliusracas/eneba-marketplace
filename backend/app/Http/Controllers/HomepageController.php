<?php

namespace App\Http\Controllers;

use App\Http\Resources\CatalogProductResource;
use App\Models\HomepageSection;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HomepageController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $blocks = [
            [
                'id' => 'banners',
                'type' => 'banner_list',
                'title' => 'Featured games',
                'items' => $this->banners()->get()->toArray(),
            ],
            [
                'id' => 'platforms',
                'type' => 'shortcut_list',
                'title' => 'Shop by platform',
                'items' => $this->platformShortcuts(),
            ],
            [
                'id' => 'best_sellers',
                'type' => 'product_list',
                'title' => 'Best sellers',
                'layout' => 'rail',
                'view_all' => ['label' => 'Browse all games', 'target_url' => '/catalog'],
                'items' => CatalogProductResource::collection($this->bestSellers()->get())->resolve($request),
            ],
            [
                'id' => 'under_10_euros',
                'type' => 'product_list',
                'title' => 'Games under €10',
                'layout' => 'grid',
                'items' => CatalogProductResource::collection($this->gamesUnderTenEuros()->get())->resolve($request),
            ],
        ];

        $blocks = array_values(array_filter($blocks, fn (array $block) => $block['items'] !== []));
        $useMutedSurface = false;
        foreach ($blocks as $index => $block) {
            if ($block['type'] !== 'product_list') {
                continue;
            }

            if ($useMutedSurface) {
                $blocks[$index]['surface'] = 'muted';
            }
            $useMutedSurface = ! $useMutedSurface;
        }

        return response()->json(['data' => $blocks]);
    }

    private function platformShortcuts(): array
    {
        $listed = Product::query()->distinct()->pluck('platform')->flip();
        $shortcuts = [];

        foreach (config('marketplace.homepage.platform_labels') as $platform => $label) {
            if ($listed->has($platform)) {
                $shortcuts[] = [
                    'id' => $platform,
                    'label' => $label,
                    'target_url' => '/catalog?'.http_build_query(['platform' => $platform]),
                ];
            }
        }

        return $shortcuts;
    }

    private function banners(): Builder
    {
        return HomepageSection::query()
            ->where('type', 'banner')
            ->where('is_active', true)
            ->orderBy('position')
            ->orderBy('id')
            ->select(['id', 'title', 'subtitle', 'image_url', 'target_url']);
    }

    private function bestSellers(): Builder
    {
        $sales = OrderItem::query()
            ->join('digital_keys', 'digital_keys.id', '=', 'order_items.digital_key_id')
            ->join('offers', 'offers.id', '=', 'digital_keys.offer_id')
            ->selectRaw('offers.product_id, count(*) as units_sold')
            ->groupBy('offers.product_id');

        return Product::query()
            ->withLowestPrice()
            ->joinSub($sales, 'sales', 'sales.product_id', '=', 'products.id')
            ->whereNotNull('available_prices.lowest_price_minor')
            ->orderByDesc('sales.units_sold')
            ->orderBy('products.id')
            ->limit(config('marketplace.homepage.best_sellers_limit'));
    }

    private function gamesUnderTenEuros(): Builder
    {
        return Product::query()
            ->withLowestPrice()
            ->where('available_prices.lowest_price_minor', '<', 1000)
            ->orderBy('available_prices.lowest_price_minor')
            ->orderBy('products.id')
            ->limit(config('marketplace.homepage.deals_limit'));
    }
}
