<?php

namespace App\Support;

final class CartLimits
{
    // Keep these ceilings stable so previously accepted purchases can be replayed.
    public const MAX_OFFERS = 100;

    public const MAX_KEYS_PER_OFFER = 50;
}
