<?php

namespace Database\Seeders;

use App\Models\HomepageSection;
use App\Models\Product;
use App\Models\Seller;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class MarketplaceDemoSeeder extends Seeder
{
    public function run(): void
    {
        $password = env('DEMO_ACCOUNT_PASSWORD');

        if (! is_string($password) || trim($password) === '') {
            throw new RuntimeException('Set DEMO_ACCOUNT_PASSWORD before running the demo seeder.');
        }

        DB::transaction(function () use ($password) {
            foreach (['users', 'products', 'sellers', 'offers', 'digital_keys', 'orders', 'order_items', 'homepage_sections'] as $table) {
                if (DB::table($table)->exists()) {
                    throw new RuntimeException("Demo seeding requires empty tables. The {$table} table already contains data.");
                }
            }

            $listedAt = now()->subDays(30);
            $timestamps = ['created_at' => $listedAt, 'updated_at' => $listedAt];

            $reviewer = User::create([
                'name' => 'Demo Reviewer',
                'email' => 'reviewer@example.test',
                'password' => $password,
                ...$timestamps,
            ]);
            $customer = User::create([
                'name' => 'Alex Demo',
                'email' => 'alex@example.test',
                'password' => Str::random(32),
                ...$timestamps,
            ]);
            User::create([
                'name' => 'Sam Demo',
                'email' => 'sam@example.test',
                'password' => Str::random(32),
                ...$timestamps,
            ]);

            $sellers = [];
            foreach (['Pixel Post', 'Checkpoint Games', 'Game Lantern'] as $name) {
                $sellers[] = Seller::create(['name' => $name, ...$timestamps]);
            }

            $keys = [];
            foreach ($this->catalog() as [$name, $platform, $region, $description, $offers]) {
                $slug = Str::slug($name.'-'.$platform.'-'.$region);
                $product = Product::create([
                    'name' => $name,
                    'slug' => $slug,
                    'description' => $description,
                    'platform' => $platform,
                    'region' => $region,
                    'image_url' => "/images/demo/products/{$slug}.webp",
                    ...$timestamps,
                ]);

                foreach ($offers as $sellerIndex => [$price, $keyCount]) {
                    $offer = $product->offers()->create([
                        'seller_id' => $sellers[$sellerIndex]->id,
                        'price_minor' => $price,
                        'is_active' => $offers[$sellerIndex][2] ?? true,
                        ...$timestamps,
                    ]);

                    for ($number = 1; $number <= $keyCount; $number++) {
                        $reference = $slug.'-'.($sellerIndex + 1).'-'.$number;
                        $keys[$reference] = $offer->digitalKeys()->create([
                            'code' => 'DEMO-NOT-REDEEMABLE-'.strtoupper($reference),
                            'created_at' => $listedAt,
                        ])->id;
                    }
                }
            }

            $orders = [
                [$reviewer, 21, ['hades-steam-global-1-1' => 1499, 'hades-steam-global-1-2' => 1499]],
                [$customer, 18, ['stardew-valley-steam-global-1-1' => 999]],
                [$reviewer, 14, ['portal-2-steam-global-1-1' => 299]],
                [$customer, 10, ['hades-steam-global-2-1' => 1799, 'stardew-valley-steam-global-2-1' => 1199]],
                [$reviewer, 7, ['hollow-knight-nintendo-switch-europe-1-1' => 1099]],
                [$customer, 3, ['celeste-nintendo-switch-europe-1-1' => 1399]],
            ];

            foreach ($orders as $index => [$user, $daysAgo, $items]) {
                $purchasedAt = now()->subDays($daysAgo);
                $order = $user->orders()->create([
                    'total_minor' => array_sum($items),
                    'idempotency_key' => 'demo-order-'.($index + 1),
                    'created_at' => $purchasedAt,
                ]);

                foreach ($items as $reference => $price) {
                    $order->items()->create([
                        'digital_key_id' => $keys[$reference],
                        'unit_price_minor' => $price,
                        'created_at' => $purchasedAt,
                    ]);
                }
            }

            HomepageSection::create([
                'type' => 'banner',
                'title' => 'Find your next PC game',
                'subtitle' => 'Browse Steam offers from our demo sellers.',
                'image_url' => '/images/demo/banners/steam.webp',
                'target_url' => '/catalog?platform=steam',
                'position' => 0,
            ]);
            HomepageSection::create([
                'type' => 'banner',
                'title' => 'Explore Nintendo Switch games',
                'image_url' => '/images/demo/banners/nintendo-switch.webp',
                'target_url' => '/catalog?platform=nintendo_switch',
                'position' => 1,
            ]);
        });
    }

    private function catalog(): array
    {
        // Offers follow seller order. Each entry gives the price in cents, initial key count, and optional active flag.
        return [
            ['Hades', 'steam', 'global', 'Escape the underworld in an action roguelike.', [[1699, 5], [1899, 4], [2099, 3]]],
            ['Hades II', 'steam', 'global', 'Wield witchcraft in a new journey through the underworld.', [[2399, 0], [2599, 4], [2899, 2]]],
            ['Stardew Valley', 'steam', 'global', 'Restore a farm and get to know the people of Pelican Town.', [[1099, 5], [1299, 4], [1499, 3]]],
            ['Portal 2', 'steam', 'global', 'Solve spatial puzzles with a portal gun.', [[399, 1], [499, 0]]],
            ['Terraria', 'steam', 'global', 'Dig, build, and explore a world of caves and creatures.', [[599, 0], [799, 0]]],
            ['Slay the Spire', 'steam', 'global', 'Build a deck as you climb a tower full of monsters.', [[1199, 4], [1499, 3]]],
            ['Hollow Knight', 'nintendo_switch', 'europe', 'Explore the ruins of a kingdom beneath the surface.', [[1199, 2], [1399, 0], [999, 3, false]]],
            ['Celeste', 'nintendo_switch', 'europe', 'Climb a mountain through precise platforming challenges.', [[1499, 3], [1699, 0]]],
            ['Mario Kart 8 Deluxe', 'nintendo_switch', 'europe', 'Race across colorful tracks with friends.', [[3999, 4], [4299, 3]]],
            ['Super Mario Odyssey', 'nintendo_switch', 'europe', 'Travel through inventive kingdoms with Mario and Cappy.', [[3899, 3], [4199, 2]]],
            ['Forza Horizon 5', 'xbox', 'europe', 'Race across an open-world take on Mexico.', [[2799, 4], [3099, 3], [3399, 2]]],
            ['Halo Infinite', 'xbox', 'europe', 'Explore Zeta Halo in the Master Chief campaign.', [[1999, 3], [2299, 2]]],
            ['Sea of Thieves', 'xbox', 'europe', 'Sail with a pirate crew and hunt for treasure.', [[1599, 4], [1799, 3]]],
            ['Ori and the Will of the Wisps', 'xbox', 'europe', 'Explore a woodland world filled with platforming challenges.', [[1199, 3], [1499, 2]]],
            ['God of War Ragnarök', 'playstation', 'europe', 'Journey through the Norse realms with Kratos and Atreus.', [[3499, 4], [3799, 3]]],
            ['Marvel’s Spider-Man 2', 'playstation', 'europe', 'Swing through New York as Peter Parker and Miles Morales.', [[4499, 0], [4699, 1]]],
            ['Ratchet & Clank: Rift Apart', 'playstation', 'europe', 'Jump between dimensions in a fast-paced adventure.', [[2499, 3], [2799, 2]]],
            ['Gran Turismo 7', 'playstation', 'europe', 'Collect cars and race them on tracks around the world.', [[3499, 3], [3699, 2]]],
        ];
    }
}
