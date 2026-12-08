<?php

namespace App\Http\Requests;

class CheckoutRequest extends CartPreviewRequest
{
    protected function prepareForValidation(): void
    {
        $key = $this->header('Idempotency-Key');

        $this->merge(['idempotency_key' => $key === null ? null : strtolower($key)]);
    }

    public function rules(): array
    {
        return [
            ...parent::rules(),
            'items.*' => ['required', 'array:offer_id,quantity,expected_unit_price_minor'],
            'items.*.expected_unit_price_minor' => ['required', 'integer:strict', 'min:1'],
            'idempotency_key' => ['required', 'uuid'],
        ];
    }
}
