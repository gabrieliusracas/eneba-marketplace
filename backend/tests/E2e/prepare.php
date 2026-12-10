<?php

use App\Models\Product;
use App\Models\Seller;
use Illuminate\Contracts\Console\Kernel;

require __DIR__.'/../../vendor/autoload.php';

if (getenv('APP_ENV') !== 'e2e') {
    throw new RuntimeException('Run E2E preparation through compose.e2e.yaml.');
}

$key = 'base64:'.base64_encode(random_bytes(32));
putenv('APP_KEY='.$key);
$_ENV['APP_KEY'] = $_SERVER['APP_KEY'] = $key;

$app = require __DIR__.'/../../bootstrap/app.php';
$kernel = $app->make(Kernel::class);
$kernel->bootstrap();
$connection = $app['db']->connection();
$identity = 'eneba_marketplace_e2e';

if ($connection->getDriverName() !== 'pgsql'
    || $connection->getConfig('host') !== 'e2e-db'
    || $connection->getDatabaseName() !== $identity
    || $connection->getConfig('username') !== $identity
    || $connection->getPdo()->query('SELECT current_database(), session_user, current_user')->fetch(PDO::FETCH_NUM)
        !== [$identity, $identity, $identity]) {
    throw new RuntimeException('Unexpected E2E database or role.');
}

if ($kernel->call('migrate', ['--force' => true]) !== 0) {
    throw new RuntimeException($kernel->output());
}

$connection->transaction(function () {
    $seller = Seller::create(['name' => 'Pixel Post']);
    $otherSeller = Seller::create(['name' => 'Game Lantern']);

    foreach (['Hollow Knight', 'Portal 2'] as $name) {
        $slug = str_replace(' ', '-', strtolower($name)).'-steam-global';
        $product = Product::create([
            'name' => $name,
            'slug' => $slug,
            'description' => 'Fictional E2E catalog listing.',
            'platform' => 'steam',
            'region' => 'global',
            'image_url' => "/images/demo/products/{$slug}.webp",
        ]);

        foreach ([$seller, $otherSeller] as $listingSeller) {
            $offer = $product->offers()->create([
                'seller_id' => $listingSeller->id,
                'price_minor' => $listingSeller->is($seller) ? 599 : 499,
                'is_active' => true,
            ]);

            for ($number = 1; $number <= 3; $number++) {
                $offer->digitalKeys()->create([
                    'code' => "E2E-FICTIONAL-{$slug}-{$listingSeller->id}-{$number}",
                ]);
            }
        }
    }
});

// The HTTP process needs the same key across requests and the container discards it on teardown.
if (file_put_contents($app->environmentFilePath(), "APP_KEY={$key}\n") === false) {
    throw new RuntimeException('Could not write the ephemeral E2E app key.');
}
