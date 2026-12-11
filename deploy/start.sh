#!/bin/sh
set -eu

if ! php artisan marketplace:initialize --no-interaction; then
    exit 1
fi

export PUBLIC_AUTHORITY="${APP_URL#*://}"

if [ "${RENDER:-}" = true ]; then
    exec apache2-foreground -D RENDER_INGRESS
fi

exec apache2-foreground
