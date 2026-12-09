<?php

namespace Tests\Postgres;

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Testing\TestCase as LaravelTestCase;

abstract class PostgresTestCase extends LaravelTestCase
{
    private static bool $migrated = false;

    public function createApplication(): Application
    {
        $this->traitsUsedByTest = class_uses_recursive(static::class);

        return TestDatabase::application();
    }

    protected function setUp(): void
    {
        parent::setUp();

        if (! self::$migrated) {
            TestDatabase::connection($this->app);
            $kernel = $this->app->make(Kernel::class);
            $result = $kernel->call('migrate', ['--force' => true]);
            self::assertSame(0, $result, $kernel->output());
            self::$migrated = true;
        }

        TestDatabase::connection($this->app)->statement(
            'TRUNCATE order_items, orders, digital_keys, offers, products, sellers, users, homepage_sections RESTART IDENTITY',
        );
    }
}
