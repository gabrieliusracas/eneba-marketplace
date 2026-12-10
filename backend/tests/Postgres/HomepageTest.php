<?php

namespace Tests\Postgres;

use Database\Seeders\MarketplaceDemoSeeder;
use Illuminate\Support\Env;

class HomepageTest extends PostgresTestCase
{
    public function test_empty_homepage_omits_all_blocks(): void
    {
        $this->getJson('/api/homepage')->assertOk()->assertExactJson(['data' => []]);
    }

    public function test_homepage_returns_ordered_blocks_and_applies_each_product_limit(): void
    {
        $environment = Env::getRepository();
        $environment->set('DEMO_ACCOUNT_PASSWORD', 'fixture-reviewer-password');
        try {
            $this->seed(MarketplaceDemoSeeder::class);
        } finally {
            $environment->clear('DEMO_ACCOUNT_PASSWORD');
        }

        $homepage = $this->getJson('/api/homepage')->assertOk()
            ->assertJsonCount(4, 'data.0.items')
            ->assertJsonCount(15, 'data.2.items')
            ->assertJsonPath('data.2.items.0.slug', 'hades-steam-global')
            ->assertJsonPath('data.2.items.1.slug', 'stardew-valley-steam-global')
            ->assertJsonCount(5, 'data.3.items');
        $bestSellers = $homepage->json('data.2.items');
        self::assertCount(15, array_unique(array_column($bestSellers, 'slug')));
        self::assertNotContains(null, array_column($bestSellers, 'lowest_price_minor'));

        config([
            'marketplace.homepage.best_sellers_limit' => 2,
            'marketplace.homepage.deals_limit' => 1,
        ]);

        $this->getJson('/api/homepage')->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('data.0.type', 'banner_list')
            ->assertJsonPath('data.1.type', 'shortcut_list')
            ->assertJsonCount(4, 'data.1.items')
            ->assertJsonPath('data.1.items.0.label', 'Steam')
            ->assertJsonPath('data.1.items.0.target_url', '/catalog?platform=steam')
            ->assertJsonPath('data.2.layout', 'rail')
            ->assertJsonMissingPath('data.2.surface')
            ->assertJsonPath('data.2.view_all.target_url', '/catalog')
            ->assertJsonCount(2, 'data.2.items')
            ->assertJsonPath('data.2.items.0.slug', 'hades-steam-global')
            ->assertJsonPath('data.3.layout', 'grid')
            ->assertJsonPath('data.3.surface', 'muted')
            ->assertJsonCount(1, 'data.3.items')
            ->assertJsonPath('data.3.items.0.lowest_price_minor', 699);

        config(['marketplace.homepage.best_sellers_limit' => 0]);

        $this->getJson('/api/homepage')->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('data.2.id', 'under_10_euros')
            ->assertJsonMissingPath('data.2.surface');
    }
}
