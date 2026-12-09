<?php

namespace Tests\Postgres;

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Database\Connection;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Bootstrap\LoadConfiguration;
use RuntimeException;

final class TestDatabase
{
    private const IDENTITY = 'eneba_marketplace_test';

    public static function application(): Application
    {
        $password = getenv('TEST_DB_PASSWORD');
        if (getenv('TEST_DB_HOST') !== 'test-db'
            || getenv('TEST_DB_DATABASE') !== self::IDENTITY
            || getenv('TEST_DB_USERNAME') !== self::IDENTITY
            || $password === false || $password === '') {
            throw new RuntimeException('Run the PostgreSQL tests through compose.test.yaml.');
        }

        // Apply the same isolated configuration in PHPUnit and standalone workers.
        $app = require __DIR__.'/../../bootstrap/app.php';
        $app->afterBootstrapping(LoadConfiguration::class, function (Application $app) use ($password): void {
            $config = $app['config'];
            $config->set('database.default', 'pgsql');
            $config->set('database.connections', ['pgsql' => [
                'driver' => 'pgsql',
                'host' => 'test-db',
                'port' => 5432,
                'database' => self::IDENTITY,
                'username' => self::IDENTITY,
                'password' => $password,
                'charset' => 'utf8',
                'search_path' => 'public',
                'options' => [\PDO::ATTR_TIMEOUT => 3],
            ]]);
            $config->set('cache.default', 'array');
            $config->set('session.driver', 'array');
            $config->set('app.key', 'base64:'.base64_encode(random_bytes(32)));
            $config->set('hashing.bcrypt.rounds', 4);
        });
        $app->make(Kernel::class)->bootstrap();

        return $app;
    }

    public static function connection(Application $app): Connection
    {
        $connection = $app['db']->connection();
        if ($connection->getDriverName() !== 'pgsql' || $connection->getConfig('host') !== 'test-db'
            || $connection->getDatabaseName() !== self::IDENTITY
            || $connection->getConfig('username') !== self::IDENTITY) {
            throw new RuntimeException('Unexpected PostgreSQL test connection settings.');
        }

        $identity = $connection->getPdo()
            ->query('SELECT current_database(), session_user, current_user')
            ->fetch(\PDO::FETCH_NUM);
        if ($identity !== array_fill(0, 3, self::IDENTITY)) {
            throw new RuntimeException('Unexpected PostgreSQL test database or role.');
        }

        return $connection;
    }
}
