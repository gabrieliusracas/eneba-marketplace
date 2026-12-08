<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'slug', 'description', 'platform', 'region', 'image_url', 'activation_instructions'])]
class Product extends Model
{
    public function offers(): HasMany
    {
        return $this->hasMany(Offer::class);
    }
}
