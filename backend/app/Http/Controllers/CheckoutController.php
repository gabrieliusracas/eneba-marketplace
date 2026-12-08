<?php

namespace App\Http\Controllers;

use App\Actions\CheckoutAction;
use App\Actions\CheckoutConflict;
use App\Http\Requests\CheckoutRequest;
use App\Http\Resources\CheckoutOrderResource;
use Illuminate\Http\JsonResponse;

class CheckoutController extends Controller
{
    public function __invoke(CheckoutRequest $request, CheckoutAction $checkout): JsonResponse
    {
        try {
            $order = $checkout($request->user(), $request->validated('idempotency_key'), $request->validated('items'));
        } catch (CheckoutConflict $conflict) {
            return response()->json([
                'message' => $conflict->getMessage(),
                'code' => $conflict->reason,
                'items' => $conflict->items,
            ], 409);
        }

        $order->load([
            'items' => fn ($items) => $items->orderBy('id'),
            'items.digitalKey.offer.product',
        ]);

        return (new CheckoutOrderResource($order))->response()
            ->setStatusCode($order->wasRecentlyCreated ? 201 : 200)
            ->header('Cache-Control', 'private, no-store');
    }
}
