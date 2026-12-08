<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class DatabaseIsolationTest extends TestCase
{
    #[DataProvider('connectionNames')]
    public function test_database_connections_are_unavailable(?string $name, string $expectedName): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage("Database connection [$expectedName] not configured.");

        DB::connection($name);
    }

    public static function connectionNames(): array
    {
        return [
            'default' => [null, 'disabled'],
            'explicit PostgreSQL' => ['pgsql', 'pgsql'],
        ];
    }
}
