<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class OrderHistoryRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'between:1,'.config('marketplace.order_history.max_page')],
            'per_page' => ['sometimes', 'integer', 'between:1,'.config('marketplace.order_history.max_per_page')],
        ];
    }
}
