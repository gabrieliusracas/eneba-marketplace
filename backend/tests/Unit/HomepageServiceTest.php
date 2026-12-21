<?php

namespace Tests\Unit;

use App\Homepage\HomepageBlockProvider;
use App\Homepage\HomepageService;
use Illuminate\Http\Request;
use PHPUnit\Framework\TestCase;

class HomepageServiceTest extends TestCase
{
    public function test_it_preserves_provider_order_and_alternates_only_nonempty_product_blocks(): void
    {
        $request = Request::create('/api/homepage');
        $first = ['id' => 'best_sellers', 'type' => 'product_list', 'title' => 'Best sellers', 'items' => [['id' => 1]], 'view_all' => ['label' => 'Browse all games', 'target_url' => '/catalog']];
        $empty = ['id' => 'empty', 'type' => 'product_list', 'title' => 'Empty', 'items' => []];
        $shortcuts = ['id' => 'platforms', 'type' => 'shortcut_list', 'title' => 'Shop by platform', 'items' => [['id' => 'steam']]];
        $second = ['id' => 'under_10_euros', 'type' => 'product_list', 'title' => 'Games under €10', 'items' => [['id' => 2]]];
        $third = ['id' => 'new_releases', 'type' => 'product_list', 'title' => 'New releases', 'items' => [['id' => 3]]];

        $homepage = new HomepageService([
            $this->provider($request, $first),
            $this->provider($request, $empty),
            $this->provider($request, $shortcuts),
            $this->provider($request, $second),
            $this->provider($request, $third),
        ]);

        self::assertSame([$first, $shortcuts, [...$second, 'surface' => 'muted'], $third], $homepage->blocks($request));
    }

    public function test_it_returns_an_empty_list_when_all_blocks_are_empty(): void
    {
        $request = Request::create('/api/homepage');
        $homepage = new HomepageService([
            $this->provider($request, ['id' => 'banners', 'type' => 'banner_list', 'title' => 'Featured games', 'items' => []]),
            $this->provider($request, ['id' => 'best_sellers', 'type' => 'product_list', 'title' => 'Best sellers', 'items' => []]),
        ]);

        self::assertSame([], $homepage->blocks($request));
    }

    private function provider(Request $request, array $block): HomepageBlockProvider
    {
        $provider = $this->createMock(HomepageBlockProvider::class);
        $provider->expects($this->once())->method('build')->with($request)->willReturn($block);

        return $provider;
    }
}
