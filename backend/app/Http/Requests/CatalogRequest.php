<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CatalogRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:100'],
            'platform' => ['sometimes', Rule::in(['steam', 'xbox', 'playstation', 'nintendo_switch'])],
            'region' => ['sometimes', Rule::in(['global', 'europe'])],
            'min_price_minor' => ['sometimes', 'integer', 'min:0'],
            'max_price_minor' => [
                'sometimes',
                'integer',
                'min:0',
                Rule::when($this->filled('min_price_minor'), ['gte:min_price_minor']),
            ],
            'sort' => ['sometimes', Rule::in(['name', 'price_asc', 'price_desc'])],
            'page' => ['sometimes', 'integer', 'between:1,10000'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ];
    }
}
