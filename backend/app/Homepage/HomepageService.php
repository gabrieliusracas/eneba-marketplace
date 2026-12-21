<?php

namespace App\Homepage;

use Illuminate\Http\Request;

class HomepageService
{
    /**
     * @param  list<HomepageBlockProvider>  $providers
     */
    public function __construct(private readonly array $providers) {}

    public function blocks(Request $request): array
    {
        $blocks = [];
        $useMutedSurface = false;

        foreach ($this->providers as $provider) {
            $block = $provider->build($request);

            if ($block['items'] === []) {
                continue;
            }

            if ($block['type'] === 'product_list') {
                if ($useMutedSurface) {
                    $block['surface'] = 'muted';
                }

                $useMutedSurface = ! $useMutedSurface;
            }

            $blocks[] = $block;
        }

        return $blocks;
    }
}
