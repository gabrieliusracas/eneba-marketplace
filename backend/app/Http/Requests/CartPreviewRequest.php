<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CartPreviewRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'items' => ['required', 'array', 'list', 'min:1', 'max:'.config('marketplace.cart.max_offers')],
            'items.*' => ['required', 'array:offer_id,quantity'],
            'items.*.offer_id' => ['required', 'integer:strict', 'min:1', 'distinct'],
            'items.*.quantity' => ['required', 'integer:strict', 'min:1', 'max:'.config('marketplace.cart.max_keys_per_offer')],
        ];
    }
}
