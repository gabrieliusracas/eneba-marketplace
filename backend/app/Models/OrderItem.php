<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['order_id', 'digital_key_id', 'unit_price_minor'])]
class OrderItem extends Model
{
    public const UPDATED_AT = null;

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function digitalKey(): BelongsTo
    {
        return $this->belongsTo(DigitalKey::class);
    }

    protected function casts(): array
    {
        return [
            'unit_price_minor' => 'integer',
        ];
    }
}
