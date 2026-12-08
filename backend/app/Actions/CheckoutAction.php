<?php

namespace App\Actions;

use App\Models\Offer;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class CheckoutAction
{
    public function __invoke(User $user, string $idempotencyKey, array $items): Order
    {
        $itemsByOffer = collect($items)->keyBy('offer_id')->sortKeys();

        return DB::transaction(function () use ($user, $idempotencyKey, $items, $itemsByOffer): Order {
            DB::statement('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');

            // Same-user retries must serialize even when their offer sets are disjoint.
            User::query()->lockForUpdate()->findOrFail($user->id);

            $order = $this->findReplay($user, $idempotencyKey, $itemsByOffer);

            if ($order !== null) {
                return $order;
            }

            // Apply current purchase limits only after checking for a completed order.
            Validator::make(['items' => $items], [
                'items' => ['array', 'max:'.config('marketplace.cart.max_offers')],
                'items.*.quantity' => ['integer:strict', 'max:'.config('marketplace.cart.max_keys_per_offer')],
            ])->validate();

            $allocations = $this->allocateKeys($itemsByOffer);
            $total = $this->calculateTotal($allocations);

            // Simulated payment succeeds when the completed order and its allocations commit.
            $order = $user->orders()->create([
                'total_minor' => $total,
                'currency_code' => 'EUR',
                'idempotency_key' => $idempotencyKey,
            ]);
            $order->items()->createMany($allocations);

            return $order;
        });
    }

    private function findReplay(User $user, string $idempotencyKey, Collection $items): ?Order
    {
        $order = $user->orders()->where('idempotency_key', $idempotencyKey)->first();

        if ($order === null) {
            return null;
        }

        $purchased = $order->items()->with('digitalKey:id,offer_id')->get()
            ->groupBy(fn ($item) => $item->digitalKey->offer_id);

        $matches = $purchased->count() === $items->count() && $items->every(
            function (array $item, int $offerId) use ($purchased): bool {
                $keys = $purchased->get($offerId);

                return $keys !== null && $keys->count() === $item['quantity']
                    && $keys->every(fn ($key) => $key->unit_price_minor === $item['expected_unit_price_minor']);
            },
        );

        if (! $matches) {
            throw new CheckoutConflict('idempotency_key_reused', 'This checkout key was already used for a different purchase.');
        }

        return $order;
    }

    private function allocateKeys(Collection $items): array
    {
        $offers = Offer::query()->whereKey($items->keys()->all())
            ->orderBy('id')->lockForUpdate()->get()->keyBy('id');

        // Availability needs a fresh statement snapshot after all offer locks are held.
        $conflicts = [];
        $allocations = [];

        foreach ($items as $offerId => $item) {
            $offer = $offers->get($offerId);

            if ($offer === null || ! $offer->is_active) {
                $conflicts[] = ['offer_id' => $offerId, 'reason' => 'unavailable'];

                continue;
            }

            if ($offer->price_minor !== $item['expected_unit_price_minor']) {
                $conflicts[] = [
                    'offer_id' => $offerId,
                    'reason' => 'price_changed',
                    'current_unit_price_minor' => $offer->price_minor,
                ];

                continue;
            }

            $keyIds = $offer->availableKeys()->orderBy('id')->limit($item['quantity'])->pluck('id');

            if ($keyIds->count() < $item['quantity']) {
                $conflicts[] = [
                    'offer_id' => $offerId,
                    'reason' => 'insufficient_stock',
                    'available_quantity' => $keyIds->count(),
                ];

                continue;
            }

            foreach ($keyIds as $keyId) {
                $allocations[] = ['digital_key_id' => $keyId, 'unit_price_minor' => $offer->price_minor];
            }
        }

        if ($conflicts !== []) {
            throw new CheckoutConflict('cart_changed', 'Review your cart before checking out again.', $conflicts);
        }

        return $allocations;
    }

    private function calculateTotal(array $allocations): int
    {
        $maxTotal = config('marketplace.checkout.max_total_minor');
        $total = 0;

        foreach ($allocations as $allocation) {
            if ($allocation['unit_price_minor'] > $maxTotal - $total) {
                throw new CheckoutConflict('total_limit_exceeded', 'The order exceeds the checkout total limit.');
            }

            $total += $allocation['unit_price_minor'];
        }

        return $total;
    }
}
