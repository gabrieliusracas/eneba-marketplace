<?php

namespace App\Console\Commands;

use Database\Seeders\MarketplaceDemoSeeder;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use PDO;
use PDOException;
use RuntimeException;
use Throwable;

class InitializeMarketplace extends Command
{
    protected $signature = 'marketplace:initialize';

    protected $description = 'Prepare the deployed marketplace before starting HTTP service';

    private const LOCK = 2026121101;

    public function handle(): int
    {
        $stage = 'production settings';

        try {
            $this->validateSettings();
            $stage = 'database connection and identity';
            $database = DB::connection();
            $pdo = $this->connect();
            $identity = $pdo->query('SELECT current_database(), session_user, current_user')->fetch(PDO::FETCH_NUM);
            $expectedRole = env('DEPLOY_DB_ROLE');

            if ($identity !== [env('DEPLOY_DB_NAME'), $expectedRole, $expectedRole]) {
                throw new RuntimeException('Unexpected database identity.');
            }

            if (env('RENDER') && ! $pdo->query('SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()')->fetchColumn()) {
                throw new RuntimeException('Database TLS is required.');
            }

            // Reconnecting would release the session lock while initialization is in progress.
            $database->setReconnector(static function (): never {
                throw new RuntimeException('Initialization lost its database connection.');
            });

            $stage = 'initialization lock';
            $pdo->exec("SET statement_timeout = '45s'");
            $pdo->query('SELECT pg_advisory_lock('.self::LOCK.')')->closeCursor();

            $stage = 'database migrations';
            if ($this->callSilent('migrate', ['--force' => true]) !== self::SUCCESS) {
                throw new RuntimeException('Migration failed.');
            }

            $stage = 'catalog search extension and index';
            $features = $pdo->query("SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm'), to_regclass('products_name_trgm_idx') IS NOT NULL")->fetch(PDO::FETCH_NUM);
            if ($features !== [true, true]) {
                throw new RuntimeException('Catalog search is unavailable.');
            }
            $this->info('PostgreSQL identity, pg_trgm, and catalog index verified.');

            $stage = 'demo bootstrap';
            $database->transaction(function () use ($database): void {
                $initializations = $database->table('demo_initializations');
                if ($initializations->where('name', 'marketplace-demo')->exists()) {
                    $this->info('Demo initialization already recorded.');

                    return;
                }

                if (env('BOOTSTRAP_DEMO') !== true) {
                    throw new RuntimeException('Explicit first-time bootstrap is required.');
                }

                if ($this->callSilent('db:seed', ['--class' => MarketplaceDemoSeeder::class, '--force' => true]) !== self::SUCCESS) {
                    throw new RuntimeException('Demo seeding failed.');
                }

                $database->table('demo_initializations')->insert([
                    'name' => 'marketplace-demo',
                    'completed_at' => now(),
                ]);
            });

            $this->info('Marketplace is ready.');

            return self::SUCCESS;
        } catch (Throwable $exception) {
            $state = $exception instanceof PDOException && preg_match('/^[A-Z0-9]{5}$/D', (string) $exception->getCode())
                ? ' (SQLSTATE '.$exception->getCode().')'
                : '';
            $this->error("Marketplace startup failed during {$stage}{$state}.");

            return self::FAILURE;
        }
        // The CLI process owns the session lock and releases it on exit.
    }

    private function validateSettings(): void
    {
        $url = config('app.url');
        $key = config('app.key');
        $decodedKey = is_string($key) && str_starts_with($key, 'base64:')
            ? base64_decode(substr($key, 7), strict: true)
            : false;
        $database = DB::connection();

        if (! app()->isProduction() || config('app.debug')
            || ! is_string($decodedKey) || strlen($decodedKey) !== 32
            || ! is_string($url) || ! preg_match('~^https?://[a-z0-9.-]+(?::[0-9]+)?$~D', $url)
            || $database->getDriverName() !== 'pgsql'
            || ! env('DEPLOY_DB_NAME') || ! env('DEPLOY_DB_ROLE')
            || config('session.driver') !== 'database' || config('cache.default') !== 'database') {
            throw new RuntimeException('Invalid deployment configuration.');
        }

        if (env('RENDER') && (! str_starts_with($url, 'https://') || ! config('session.secure')
            || ! in_array(substr($url, 8), config('sanctum.stateful', []), true))) {
            throw new RuntimeException('Invalid Render origin or session configuration.');
        }
    }

    private function connect(): PDO
    {
        for ($attempt = 1; ; $attempt++) {
            try {
                return DB::connection()->getPdo();
            } catch (PDOException $exception) {
                if ($attempt === 5) {
                    throw $exception;
                }
                sleep(2);
            }
        }
    }
}
