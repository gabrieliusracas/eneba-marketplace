<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        $this->updateCoverUrls(useTitle: true);
    }

    public function down(): void
    {
        $this->updateCoverUrls(useTitle: false);
    }

    private function updateCoverUrls(bool $useTitle): void
    {
        DB::table('products')
            ->select(['id', 'name', 'slug'])
            ->where('image_url', 'like', '/images/demo/products/%.webp')
            ->eachById(function (object $product) use ($useTitle): void {
                $titleSlug = Str::slug($product->name);
                $titleUrl = "/images/demo/products/{$titleSlug}.webp";
                $variantUrl = "/images/demo/products/{$product->slug}.webp";

                // Match the exact demo URL so custom artwork is preserved.
                DB::table('products')
                    ->where('id', $product->id)
                    ->where('image_url', $useTitle ? $variantUrl : $titleUrl)
                    ->update(['image_url' => $useTitle ? $titleUrl : $variantUrl]);
            });
    }
};
