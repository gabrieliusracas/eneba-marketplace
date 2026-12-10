<?php

namespace Tests\Postgres;

use App\Models\Offer;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Seller;
use App\Models\User;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;

class CheckoutTest extends PostgresTestCase
{
    public function test_replay_preserves_the_original_purchase_and_orders_are_scoped_to_the_owner(): void
    {
        $buyer = User::factory()->create();
        $other = User::factory()->create();
        $first = $this->offer(stock: 3);
        $second = $this->offer(stock: 2, price: 799);
        $items = [$this->line($first, 2), $this->line($second)];
        $headers = ['Idempotency-Key' => (string) Str::uuid()];

        foreach (['/api/user', '/api/orders', '/api/orders/1'] as $path) {
            $this->getJson($path)->assertUnauthorized()->assertHeader('Cache-Control', 'no-store, private');
        }
        $this->postJson('/api/checkout', compact('items'), $headers)
            ->assertUnauthorized()->assertJsonPath('code', 'unauthenticated')
            ->assertHeader('Cache-Control', 'no-store, private');

        $this->actingAs($buyer);
        $this->postJson('/api/checkout', compact('items'))
            ->assertUnprocessable()->assertJsonValidationErrors('idempotency_key')
            ->assertHeader('Cache-Control', 'no-store, private');

        $availableCodes = fn () => [
            ...$first->availableKeys()->orderBy('id')->pluck('code')->all(),
            ...$second->availableKeys()->orderBy('id')->pluck('code')->all(),
        ];
        $before = $availableCodes();
        self::assertCount(5, $before);

        $purchase = $this->postJson('/api/checkout', compact('items'), $headers)
            ->assertCreated()->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonPath('data.total_minor', 1797)->assertJsonPath('data.currency_code', 'EUR')
            ->assertJsonCount(3, 'data.items')
            ->assertJsonPath('data.items.0.unit_price_minor', 499)
            ->assertJsonPath('data.items.0.code', $first->digitalKeys()->orderBy('id')->value('code'));

        $delivered = array_column($purchase->json('data.items'), 'code');
        $remaining = $availableCodes();
        self::assertCount(2, $remaining);
        self::assertEqualsCanonicalizing($delivered, array_values(array_diff($before, $remaining)));

        $this->postJson('/api/checkout', compact('items'), $headers)
            ->assertOk()->assertExactJson($purchase->json());
        self::assertSame($remaining, $availableCodes());

        config(['marketplace.cart.max_keys_per_offer' => 1]);
        $first->update(['price_minor' => 599]);
        $this->postJson('/api/checkout', ['items' => array_reverse($items)], $headers)
            ->assertOk()->assertHeader('Cache-Control', 'no-store, private')->assertExactJson($purchase->json());
        self::assertSame($remaining, $availableCodes());

        $this->postJson('/api/checkout', ['items' => [$this->line($first), $items[1]]], $headers)
            ->assertConflict()->assertJsonPath('code', 'idempotency_key_reused')
            ->assertHeader('Cache-Control', 'no-store, private');

        $id = $purchase->json('data.id');
        $this->getJson('/api/orders')->assertOk()->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonPath('data.0.id', $id)->assertJsonPath('data.0.items_count', 3)
            ->assertJsonMissingPath('data.0.items');
        $this->getJson("/api/orders/$id")->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')->assertExactJson($purchase->json());

        $this->app['auth']->forgetGuards();
        $this->actingAs($other, 'web');
        $this->getJson('/api/orders')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson("/api/orders/$id")->assertNotFound()->assertJsonPath('code', 'not_found')
            ->assertJsonMissingPath('data')->assertHeader('Cache-Control', 'no-store, private');
        self::assertSame(1, Order::count());
        self::assertSame(3, OrderItem::count());
    }

    public function test_price_and_stock_conflicts_leave_the_entire_cart_unpurchased(): void
    {
        $available = $this->offer();
        $repriced = $this->offer(price: 799);
        $short = $this->offer();
        $items = [$this->line($available), $this->line($repriced), $this->line($short, 2)];
        $items[1]['expected_unit_price_minor'] = 1;

        $this->actingAs(User::factory()->create())
            ->postJson('/api/checkout', compact('items'), ['Idempotency-Key' => (string) Str::uuid()])
            ->assertConflict()->assertJsonPath('code', 'cart_changed')
            ->assertJsonPath('items.0.reason', 'price_changed')
            ->assertJsonPath('items.0.current_unit_price_minor', 799)
            ->assertJsonPath('items.1.reason', 'insufficient_stock')
            ->assertJsonPath('items.1.available_quantity', 1);

        self::assertSame(0, Order::count());
        self::assertSame(0, OrderItem::count());
        self::assertSame(1, $available->availableKeys()->count());
    }

    public function test_failed_second_allocation_rolls_back_order_and_first_allocation(): void
    {
        $offer = $this->offer(stock: 2);
        $headers = ['Idempotency-Key' => (string) Str::uuid()];
        $items = [$this->line($offer, 2)];
        $firstKeyId = $offer->digitalKeys()->orderBy('id')->value('id');
        $attempts = 0;
        $beforeFailure = null;

        OrderItem::creating(function (OrderItem $item) use (&$attempts, &$beforeFailure, $firstKeyId): void {
            if (++$attempts === 2) {
                // Reach PostgreSQL's unique constraint after the first item has been inserted.
                $beforeFailure = [Order::count(), OrderItem::count()];
                $item->digital_key_id = $firstKeyId;
            }
        });

        $this->actingAs(User::factory()->create())
            ->postJson('/api/checkout', compact('items'), $headers)
            ->assertInternalServerError()->assertJsonPath('code', 'server_error')
            ->assertHeader('Cache-Control', 'no-store, private');
        self::assertSame(2, $attempts);
        self::assertSame([1, 1], $beforeFailure);
        self::assertSame(0, Order::count());
        self::assertSame(0, OrderItem::count());
        self::assertSame(2, $offer->availableKeys()->count());

        $this->postJson('/api/checkout', compact('items'), $headers)->assertCreated();
        self::assertSame(2, OrderItem::count());
    }

    public function test_concurrent_buyers_cannot_purchase_the_same_final_key(): void
    {
        $offer = $this->offer();
        $first = User::factory()->create();
        $second = User::factory()->create();

        $results = $this->race('offers', $offer->id, [
            [$first->id, (string) Str::uuid(), $this->line($offer)],
            [$second->id, (string) Str::uuid(), $this->line($offer)],
        ]);

        self::assertSame([201, 409], array_column($results, 'status'));
        self::assertSame('cart_changed', $results[1]['body']['code']);
        self::assertSame('insufficient_stock', $results[1]['body']['items'][0]['reason']);
        self::assertSame(1, Order::count());
        self::assertSame(1, OrderItem::count());
        self::assertSame(0, $offer->availableKeys()->count());
    }

    public function test_concurrent_disjoint_carts_cannot_reuse_the_same_buyer_checkout_key(): void
    {
        $buyer = User::factory()->create();
        $first = $this->offer();
        $second = $this->offer();
        $key = (string) Str::uuid();

        $results = $this->race('users', $buyer->id, [
            [$buyer->id, $key, $this->line($first)],
            [$buyer->id, $key, $this->line($second)],
        ]);

        self::assertSame([201, 409], array_column($results, 'status'));
        self::assertSame('idempotency_key_reused', $results[1]['body']['code']);
        self::assertSame(1, Order::count());
        self::assertSame(1, OrderItem::count());
        self::assertSame(1, $first->availableKeys()->count() + $second->availableKeys()->count());
    }

    public function test_concurrent_exact_retries_return_one_order_and_one_replay(): void
    {
        $buyer = User::factory()->create();
        $offer = $this->offer();
        $request = [$buyer->id, (string) Str::uuid(), $this->line($offer)];

        $results = $this->race('users', $buyer->id, [$request, $request]);

        self::assertSame([200, 201], array_column($results, 'status'));
        self::assertSame($results[0]['body'], $results[1]['body']);
        self::assertSame(1, Order::count());
        self::assertSame(1, OrderItem::count());
    }

    private function offer(int $stock = 1, int $price = 499): Offer
    {
        $product = Product::create([
            'name' => 'Fixture game',
            'slug' => (string) Str::uuid(),
            'description' => 'Test product',
            'platform' => 'steam',
            'region' => 'global',
            'image_url' => '/fixture.png',
        ]);
        $seller = Seller::firstOrCreate(['name' => 'Fixture seller']);
        $offer = $product->offers()->create(['seller_id' => $seller->id, 'price_minor' => $price]);
        for ($i = 0; $i < $stock; $i++) {
            $offer->digitalKeys()->create(['code' => 'TEST-'.Str::uuid()]);
        }

        return $offer;
    }

    private function line(Offer $offer, int $quantity = 1): array
    {
        return ['offer_id' => $offer->id, 'quantity' => $quantity, 'expected_unit_price_minor' => $offer->price_minor];
    }

    private function race(string $table, int $id, array $requests): array
    {
        $connection = TestDatabase::connection($this->app);
        $workers = [];

        try {
            $connection->beginTransaction();
            $connection->table($table)->where('id', $id)->lockForUpdate()->first();
            foreach ($requests as $request) {
                $worker = new Process([PHP_BINARY, __DIR__.'/checkout-worker.php', json_encode($request, JSON_THROW_ON_ERROR)], timeout: 15);
                $workers[] = $worker;
                $worker->start();
            }

            // Release the barrier only once both requests are blocked on PostgreSQL locks.
            $deadline = microtime(true) + 10;
            do {
                $waiting = 0;
                foreach ($workers as $worker) {
                    if (! $worker->isRunning()) {
                        self::fail($worker->getErrorOutput().$worker->getOutput());
                    }
                    $pid = (int) strtok($worker->getOutput(), "\n");
                    if ($pid > 0 && $connection->scalar('SELECT cardinality(pg_blocking_pids(?))', [$pid]) > 0) {
                        $waiting++;
                    }
                }
                if ($waiting === count($workers)) {
                    break;
                }
                usleep(20_000);
            } while (microtime(true) < $deadline);

            self::assertSame(count($workers), $waiting, 'Both checkout workers must be waiting before the barrier is released.');
            $connection->commit();

            $results = [];
            foreach ($workers as $worker) {
                self::assertSame(0, $worker->wait(), $worker->getErrorOutput().$worker->getOutput());
                [, $response] = explode("\n", $worker->getOutput(), 2);
                $results[] = json_decode($response, true, flags: JSON_THROW_ON_ERROR);
            }
            usort($results, fn (array $a, array $b) => $a['status'] <=> $b['status']);

            return $results;
        } finally {
            if ($connection->transactionLevel() > 0) {
                $connection->rollBack();
            }
            foreach ($workers as $worker) {
                $worker->stop(1);
            }
        }
    }
}
