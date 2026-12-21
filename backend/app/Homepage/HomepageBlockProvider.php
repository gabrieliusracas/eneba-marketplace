<?php

namespace App\Homepage;

use Illuminate\Http\Request;

interface HomepageBlockProvider
{
    /**
     * @return array{id: string, type: string, title: string, items: list<array<string, mixed>>, view_all?: array{label: string, target_url: string}}
     */
    public function build(Request $request): array;
}
