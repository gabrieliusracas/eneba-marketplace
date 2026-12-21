<?php

namespace App\Homepage;

use App\Models\Product;
use Illuminate\Http\Request;

class PlatformShortcutBlockProvider implements HomepageBlockProvider
{
    public function build(Request $request): array
    {
        $listed = Product::query()->distinct()->pluck('platform')->flip();
        $shortcuts = [];

        foreach (config('marketplace.homepage.platform_labels') as $platform => $label) {
            if ($listed->has($platform)) {
                $shortcuts[] = [
                    'id' => $platform,
                    'label' => $label,
                    'target_url' => '/catalog?'.http_build_query(['platform' => $platform]),
                ];
            }
        }

        return [
            'id' => 'platforms',
            'type' => 'shortcut_list',
            'title' => 'Shop by platform',
            'items' => $shortcuts,
        ];
    }
}
