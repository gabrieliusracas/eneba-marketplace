<?php

namespace App\Http\Controllers;

use App\Http\Requests\OrderHistoryRequest;
use App\Http\Resources\OrderDetailsResource;
use App\Http\Resources\OrderSummaryResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderHistoryController extends Controller
{
    public function index(OrderHistoryRequest $request): JsonResponse
    {
        $pagination = $request->validated();
        $orders = $request->user()->orders()
            ->withCount('items')
            ->latest()
            ->orderByDesc('id')
            ->paginate($pagination['per_page'] ?? config('marketplace.order_history.default_per_page'))
            ->appends($pagination);

        return OrderSummaryResource::collection($orders)->response()
            ->header('Cache-Control', 'private, no-store');
    }

    public function show(Request $request, string $order): JsonResponse
    {
        $orderId = filter_var($order, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        abort_if($orderId === false, 404);

        $order = $request->user()->orders()->findOrFail($orderId);
        $order->load([
            'items' => fn ($items) => $items->orderBy('id'),
            'items.digitalKey.offer.product',
        ]);

        return (new OrderDetailsResource($order))->response()
            ->header('Cache-Control', 'private, no-store');
    }
}
