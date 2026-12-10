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
            $sam = User::create([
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
                $coverSlug = Str::slug($name);
                $product = Product::create([
                    'name' => $name,
                    'slug' => $slug,
                    'description' => $description,
                    'platform' => $platform,
                    'region' => $region,
                    'image_url' => "/images/demo/products/{$coverSlug}.webp",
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
                [$sam, 20, ['hades-steam-europe-1-1' => 1499, 'hollow-knight-steam-global-1-1' => 899]],
                [$customer, 17, ['dead-cells-steam-europe-1-1' => 1399, 'celeste-steam-global-1-1' => 899]],
                [$sam, 15, ['forza-horizon-5-xbox-global-1-1' => 2499, 'sea-of-thieves-xbox-global-1-1' => 1399]],
                [$customer, 12, ['stardew-valley-nintendo-switch-global-1-1' => 999, 'hollow-knight-steam-global-1-2' => 899]],
                [$sam, 9, ['gran-turismo-7-playstation-global-1-1' => 3199, 'returnal-playstation-global-1-1' => 2899]],
                [$customer, 6, ['hades-steam-europe-2-1' => 1699, 'dead-cells-steam-europe-1-2' => 1299]],
                [$sam, 4, ['hollow-knight-xbox-global-1-1' => 1099, 'celeste-playstation-global-1-1' => 899]],
                [$customer, 2, ['forza-horizon-5-xbox-global-1-2' => 2599, 'gran-turismo-7-playstation-global-2-1' => 3499]],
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
            HomepageSection::create([
                'type' => 'banner',
                'title' => 'Find your next Xbox game',
                'subtitle' => 'Browse racing, action, and adventure games.',
                'image_url' => '/images/demo/banners/xbox.webp',
                'target_url' => '/catalog?platform=xbox',
                'position' => 2,
            ]);
            HomepageSection::create([
                'type' => 'banner',
                'title' => 'Explore PlayStation games',
                'subtitle' => 'Discover games from across the PlayStation catalog.',
                'image_url' => '/images/demo/banners/playstation.webp',
                'target_url' => '/catalog?platform=playstation',
                'position' => 3,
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
            ['Slay the Spire', 'steam', 'global', 'Build a deck as you climb a tower full of monsters.', [[899, 4], [1499, 3]]],
            ['Hollow Knight', 'nintendo_switch', 'europe', 'Explore the ruins of a kingdom beneath the surface.', [[1199, 2], [1399, 0], [999, 3, false]]],
            ['Celeste', 'nintendo_switch', 'europe', 'Climb a mountain through precise platforming challenges.', [[1499, 3], [1699, 0]]],
            ['Mario Kart 8 Deluxe', 'nintendo_switch', 'europe', 'Race across colorful tracks with friends.', [[3999, 4], [4299, 3]]],
            ['Super Mario Odyssey', 'nintendo_switch', 'europe', 'Travel through inventive kingdoms with Mario and Cappy.', [[3899, 3], [4199, 2]]],
            ['Forza Horizon 5', 'xbox', 'europe', 'Race across an open-world take on Mexico.', [[2799, 4], [3099, 3], [3399, 2]]],
            ['Halo Infinite', 'xbox', 'europe', 'Explore Zeta Halo in the Master Chief campaign.', [[1999, 3], [2299, 2]]],
            ['Sea of Thieves', 'xbox', 'europe', 'Sail with a pirate crew and hunt for treasure.', [[1599, 4], [1799, 3]]],
            ['Ori and the Will of the Wisps', 'xbox', 'europe', 'Explore a woodland world filled with platforming challenges.', [[999, 3], [1499, 2]]],
            ['God of War Ragnarök', 'playstation', 'europe', 'Journey through the Norse realms with Kratos and Atreus.', [[3499, 4], [3799, 3]]],
            ['Marvel’s Spider-Man 2', 'playstation', 'europe', 'Swing through New York as Peter Parker and Miles Morales.', [[4499, 0], [4699, 1]]],
            ['Ratchet & Clank: Rift Apart', 'playstation', 'europe', 'Jump between dimensions in a fast-paced adventure.', [[2499, 3], [2799, 2]]],
            ['Gran Turismo 7', 'playstation', 'europe', 'Collect cars and race them on tracks around the world.', [[3499, 3], [3699, 2]]],

            ['Hades', 'steam', 'europe', 'Battle through the underworld in a run-based action game.', [[1599, 4], [1799, 3]]],
            ['Hollow Knight', 'steam', 'global', 'Map an underground kingdom and discover new paths.', [[999, 5], [1199, 3]]],
            ['Celeste', 'steam', 'global', 'Master precise jumps on a climb up Celeste Mountain.', [[999, 4], [1199, 2]]],
            ['Dead Cells', 'steam', 'europe', 'Try new weapons and routes on repeated runs through a changing castle.', [[1499, 5], [1699, 3]]],
            ['Disco Elysium', 'steam', 'europe', 'Investigate a mystery through conversations and character choices.', [[1000, 3], [1299, 2]]],
            ['Into the Breach', 'steam', 'global', 'Use turn-based tactics to defend cities from giant creatures.', [[699, 4], [899, 2]]],

            ['Hades', 'nintendo_switch', 'global', 'Escape the underworld across a series of fast-paced runs.', [[1799, 4], [1999, 2]]],
            ['Stardew Valley', 'nintendo_switch', 'global', 'Grow crops, raise animals, and meet the townspeople.', [[1099, 4], [1299, 2]]],
            ['Hollow Knight', 'nintendo_switch', 'global', 'Explore winding caverns in a ruined kingdom.', [[1199, 3], [1399, 2]]],
            ['Metroid Dread', 'nintendo_switch', 'global', 'Search an alien planet and evade pursuing machines.', [[3999, 4], [4499, 2]]],
            ['Pikmin 4', 'nintendo_switch', 'europe', 'Lead a team of Pikmin on a rescue expedition.', [[3799, 3], [4199, 2]]],
            ['Splatoon 3', 'nintendo_switch', 'europe', 'Compete in colorful team battles built around ink.', [[3599, 3], [3899, 2]]],
            ['Katana ZERO', 'nintendo_switch', 'europe', 'Plan quick strikes through action-heavy stages.', [[799, 4], [999, 2]]],

            ['Forza Horizon 5', 'xbox', 'global', 'Drive through open-world Mexico and enter racing events.', [[2699, 5], [2999, 3]]],
            ['Sea of Thieves', 'xbox', 'global', 'Sail with a crew and follow clues to hidden treasure.', [[1499, 4], [1799, 2]]],
            ['Hollow Knight', 'xbox', 'global', 'Unlock routes through the caverns of an old kingdom.', [[1199, 4], [1399, 2]]],
            ['Psychonauts 2', 'xbox', 'global', 'Explore puzzle-filled worlds shaped by their characters.', [[1999, 4], [2299, 2]]],
            ['Hi-Fi Rush', 'xbox', 'europe', 'Fight and move in time with the music.', [[1599, 3], [1899, 2]]],
            ['Ori and the Blind Forest', 'xbox', 'europe', 'Guide Ori through a forest of platforming challenges.', [[799, 0], [999, 3, false]]],

            ['Gran Turismo 7', 'playstation', 'global', 'Build a car collection and compete on international circuits.', [[3399, 4], [3599, 3]]],
            ['Returnal', 'playstation', 'global', 'Explore a hostile planet through repeating action runs.', [[2999, 4], [3299, 2]]],
            ['Celeste', 'playstation', 'global', 'Climb a mountain one platforming challenge at a time.', [[999, 4], [1299, 2]]],
            ['God of War Ragnarök', 'playstation', 'global', 'Travel through Norse realms and battle mythic opponents.', [[3599, 4], [3899, 2]]],
            ['Ghost of Tsushima', 'playstation', 'europe', 'Explore Tsushima and defend it through swordplay and stealth.', [[2999, 4], [3499, 2]]],
            ['Astro Bot', 'playstation', 'europe', 'Explore colorful planets and reunite a scattered crew.', [[4499, 3], [4799, 2]]],
            ['The Last of Us Part I', 'playstation', 'europe', 'Cross a post-pandemic landscape in a story-driven adventure.', [[3299, 3], [3599, 2]]],
        ];
    }
}
