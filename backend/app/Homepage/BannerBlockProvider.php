<?php

namespace App\Homepage;

use App\Models\HomepageSection;
use Illuminate\Http\Request;

class BannerBlockProvider implements HomepageBlockProvider
{
    public function build(Request $request): array
    {
        $banners = HomepageSection::query()
            ->where('type', 'banner')
            ->where('is_active', true)
            ->orderBy('position')
            ->orderBy('id')
            ->select(['id', 'title', 'subtitle', 'image_url', 'target_url'])->get();

        return [
            'id' => 'banners',
            'type' => 'banner_list',
            'title' => 'Featured games',
            'items' => $banners->toArray(),
        ];
    }
}
