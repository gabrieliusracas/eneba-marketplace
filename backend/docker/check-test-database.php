<?php

$host = getenv('TEST_DB_HOST');
$database = getenv('TEST_DB_DATABASE');
$user = getenv('TEST_DB_USERNAME');
$password = getenv('TEST_DB_PASSWORD');

if ($host !== 'test-db' || $database !== 'eneba_marketplace_test'
    || $user !== 'eneba_marketplace_test' || $password === false || $password === '') {
    throw new RuntimeException('Run this check through compose.test.yaml with the dedicated PostgreSQL settings.');
}

$connection = new PDO("pgsql:host=$host;port=5432;dbname=$database;connect_timeout=3", $user, $password);
$identity = $connection->query('SELECT current_database(), session_user')->fetch(PDO::FETCH_NUM);

if ($identity !== [$database, $user]) {
    throw new RuntimeException('The PostgreSQL database or login does not match the test configuration.');
}

echo "Connected to the isolated PostgreSQL test database.\n";
