<?php

namespace App\Http\Controllers;

use App\Http\Requests\CatalogRequest;
use App\Http\Resources\CatalogProductResource;
use App\Models\Offer;
use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CatalogController extends Controller
{
    public function __invoke(CatalogRequest $request): AnonymousResourceCollection
    {
        $filters = $request->validated();

        $availablePrices = Offer::query()
            ->where('is_active', true)
            ->whereHas('digitalKeys', fn (Builder $keys) => $keys->whereDoesntHave('orderItem'))
            ->selectRaw('product_id, min(price_minor) as lowest_price_minor')
            ->groupBy('product_id');

        $products = Product::query()
            ->leftJoinSub($availablePrices, 'available_prices', 'available_prices.product_id', '=', 'products.id')
            ->select('products.*', 'available_prices.lowest_price_minor');

        foreach (['platform', 'region'] as $field) {
            if (isset($filters[$field])) {
                $products->where("products.$field", $filters[$field]);
            }
        }

        if (isset($filters['min_price_minor'])) {
            $products->where('available_prices.lowest_price_minor', '>=', $filters['min_price_minor']);
        }

        if (isset($filters['max_price_minor'])) {
            $products->where('available_prices.lowest_price_minor', '<=', $filters['max_price_minor']);
        }

        $this->applySearch($products, trim($filters['q'] ?? ''), $filters['sort'] ?? null);

        match ($filters['sort'] ?? 'name') {
            'price_asc' => $products->orderByRaw('available_prices.lowest_price_minor asc nulls last'),
            'price_desc' => $products->orderByRaw('available_prices.lowest_price_minor desc nulls last'),
            'name' => $products->orderBy('products.name'),
        };

        return CatalogProductResource::collection(
            $products->orderBy('products.id')->paginate($filters['per_page'] ?? 12)->appends($filters),
        );
    }

    private function applySearch(Builder $products, string $search, ?string $sort): void
    {
        if ($search === '') {
            return;
        }

        $pattern = '%'.strtr($search, ['!' => '!!', '%' => '!%', '_' => '!_']).'%';
        $literalMatch = "products.name ilike ? escape '!'";
        $useTypoMatching = mb_strlen($search) >= 3;

        $products->where(function (Builder $matches) use ($literalMatch, $pattern, $search, $useTypoMatching): void {
            $matches->whereRaw($literalMatch, [$pattern]);

            if ($useTypoMatching) {
                $matches->orWhereRaw('products.name %> ?', [$search]);
            }
        });

        if ($sort === null && $useTypoMatching) {
            $products
                ->orderByRaw("case when $literalMatch then 0 else 1 end", [$pattern])
                ->orderByRaw('word_similarity(?, products.name) desc', [$search]);
        }
    }
}
