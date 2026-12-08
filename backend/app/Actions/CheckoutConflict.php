<?php

namespace App\Actions;

use RuntimeException;

class CheckoutConflict extends RuntimeException
{
    public function __construct(public readonly string $reason, string $message, public readonly array $items = [])
    {
        parent::__construct($message);
    }
}
