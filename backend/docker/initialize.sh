#!/bin/sh
set -eu

if [ ! -L .env ] || [ "${DB_HOST:-}" != db ] || [ "${DB_DATABASE:-}" != eneba_marketplace ]; then
    printf '%s\n' 'Run initialization inside the Compose development backend.' >&2
    exit 1
fi

if [ ! -f storage/docker.env ]; then
    key=$(php artisan key:generate --show --no-ansi)
    umask 077
    printf 'APP_KEY=%s\n' "$key" > storage/docker.env
fi

php artisan migrate
password=$(php -r 'echo bin2hex(random_bytes(12));')
DEMO_ACCOUNT_PASSWORD="$password" php artisan db:seed
printf '\nReviewer account: reviewer@example.test\nPassword: %s\n' "$password"
