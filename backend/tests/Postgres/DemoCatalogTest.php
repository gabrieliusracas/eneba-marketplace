<?php

namespace Tests\Postgres;

use App\Models\Offer;
use Database\Seeders\MarketplaceDemoSeeder;
use Illuminate\Support\Env;

class DemoCatalogTest extends PostgresTestCase
{
    public function test_demo_catalog_supports_search_filters_and_multiple_pages(): void
    {
        $environment = Env::getRepository();
        $environment->set('DEMO_ACCOUNT_PASSWORD', 'fixture-reviewer-password');
        try {
            $this->seed(MarketplaceDemoSeeder::class);
        } finally {
            $environment->clear('DEMO_ACCOUNT_PASSWORD');
        }

        $ids = [];
        foreach ([1 => 12, 2 => 12, 3 => 12, 4 => 8] as $page => $size) {
            $response = $this->getJson('/api/products?page='.$page)->assertOk()
                ->assertJsonCount($size, 'data')
                ->assertJsonPath('meta.total', 44)
                ->assertJsonPath('meta.last_page', 4);
            $ids = array_merge($ids, array_column($response->json('data'), 'id'));
        }
        self::assertCount(44, array_unique($ids));

        $this->getJson('/api/products?q=Hades&platform=steam&region=europe')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'hades-steam-europe');
        $this->getJson('/api/products?q=Holow%20Knight&sort=name')->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('data.0.slug', 'hollow-knight-nintendo-switch-europe')
            ->assertJsonPath('data.3.slug', 'hollow-knight-xbox-global');
        $this->getJson('/api/products?platform=steam&min_price_minor=999&max_price_minor=1000&sort=price_asc')
            ->assertOk()->assertJsonCount(3, 'data')
            ->assertJsonPath('data.0.slug', 'hollow-knight-steam-global')
            ->assertJsonPath('data.1.slug', 'celeste-steam-global')
            ->assertJsonPath('data.2.lowest_price_minor', 1000);
        $this->getJson('/api/products?platform=steam&min_price_minor=999&max_price_minor=1000&sort=price_desc')
            ->assertOk()->assertJsonCount(3, 'data')
            ->assertJsonPath('data.0.lowest_price_minor', 1000)
            ->assertJsonPath('data.1.slug', 'hollow-knight-steam-global')
            ->assertJsonPath('data.2.slug', 'celeste-steam-global');

        foreach (['portal-2-steam-global', 'terraria-steam-global', 'ori-and-the-blind-forest-xbox-europe'] as $slug) {
            $this->getJson('/api/products/'.$slug)->assertOk()->assertJsonPath('data.lowest_price_minor', null);
        }
        $this->getJson('/api/products/hades-ii-steam-global')->assertOk()
            ->assertJsonPath('data.lowest_price_minor', 2599);
        $this->getJson('/api/products/hollow-knight-nintendo-switch-europe')->assertOk()
            ->assertJsonCount(2, 'data.offers')
            ->assertJsonPath('data.lowest_price_minor', 1199);

        $offer = Offer::query()->whereRelation('product', 'slug', 'hollow-knight-nintendo-switch-europe')
            ->where('price_minor', 1199)->firstOrFail();
        $this->postJson('/api/cart/preview', ['items' => [['offer_id' => $offer->id, 'quantity' => 2]]])
            ->assertOk()->assertJsonPath('data.items.0.available_quantity', 1)
            ->assertJsonPath('data.items.0.status', 'insufficient_stock');
    }
}
