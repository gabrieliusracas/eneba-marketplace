<?php

use App\Models\User;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Tests\Postgres\TestDatabase;

require __DIR__.'/../../vendor/autoload.php';

[$userId, $key, $item] = json_decode($argv[1], true, flags: JSON_THROW_ON_ERROR);
$app = TestDatabase::application();
$connection = TestDatabase::connection($app);
$connection->statement("SET statement_timeout = '12s'");
echo $connection->scalar('SELECT pg_backend_pid()').PHP_EOL;

$app['auth']->guard('web')->setUser(User::findOrFail($userId));
$request = Request::create('/api/checkout', 'POST', server: [
    'HTTP_ACCEPT' => 'application/json',
    'CONTENT_TYPE' => 'application/json',
    'HTTP_IDEMPOTENCY_KEY' => $key,
], content: json_encode(['items' => [$item]], JSON_THROW_ON_ERROR));
$response = $app->make(Kernel::class)->handle($request);

echo json_encode([
    'status' => $response->getStatusCode(),
    'body' => json_decode($response->getContent(), true, flags: JSON_THROW_ON_ERROR),
], JSON_THROW_ON_ERROR);
