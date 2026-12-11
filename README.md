# Eneba Marketplace

Internship assignment for Eneba Intern 2027.

A digital marketplace application built with React,
TypeScript, Laravel, and PostgreSQL.

## Run locally with Docker

Use Docker Engine 28.0 or newer for isolated test networking and Docker
Compose 2.39.4 or newer for Watch's initial sync. On Windows, start Docker
Desktop in Linux container mode. Check versions with `docker version` and
`docker compose version`. [Engine release notes](https://docs.docker.com/engine/release-notes/28/)
· [Compose release notes](https://github.com/docker/compose/releases/tag/v2.39.4)

From the repository root, run the following commands.

```powershell
docker compose up --build -d --wait
docker compose exec backend sh docker/initialize.sh
```

Run initialization once for a fresh Compose database. It creates a persistent
Laravel app key, applies migrations, seeds the demo data, and prints the
generated password for `reviewer@example.test`. Keep that password locally.

Open http://localhost:5173 for the React storefront shell or
http://localhost:5173/api/products for the seeded API. Vite proxies Laravel
and Sanctum requests through the same browser origin. The marketplace UI is
still pending.

Use `docker compose up -d --wait` for subsequent starts and `docker compose down` to
stop the stack. The named volumes retain the database and app key.

Run `docker compose watch` during development. It syncs Laravel application,
route, configuration, database, resource, and test files, plus React source,
public assets, the HTML entry point, frontend test fixtures, and Vite, Vitest,
and TypeScript configuration. Changes to dependency manifests or lockfiles
rebuild the affected service. Apply new migrations
explicitly with `docker compose exec backend php artisan migrate`. After
editing a Dockerfile or files outside the watch rules, run
`docker compose up --build -d --wait`.

Compose uses its own database and configuration. It leaves the native
PostgreSQL service and `backend/.env` in place. To browse the Compose
development database in PhpStorm, add a separate data source with host
`127.0.0.1`, port `5433`, database and user `eneba_marketplace`, and the local
password in `compose.yaml`.

## Native development

Use two PowerShell terminals from the repository root.

In the backend terminal, install the PHP dependencies. On a fresh checkout, create the local environment file and generate its application key.

```powershell
Set-Location backend
composer install
if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
    php artisan key:generate
}
php artisan serve
```

Open http://127.0.0.1:8000 for the Laravel welcome page or http://127.0.0.1:8000/up for the framework health check.

Enter your database name, username, and password in `backend/.env` when you are ready to connect. Adjust `DB_HOST` and `DB_PORT` if your PostgreSQL server uses different settings. The welcome page runs before the database is configured.

In the frontend terminal, install from the npm lockfile and start Vite.

```powershell
Set-Location frontend
npm.cmd ci
$env:API_PROXY_TARGET = 'http://127.0.0.1:8000'
npm.cmd run dev
```

Open http://localhost:5173 and make API requests through that origin. In
`backend/.env`, add `SANCTUM_STATEFUL_DOMAINS=localhost:5173` for cookie-based
authentication through Vite. Restart Laravel if you change its environment.
If Vite uses another port, use that port in the setting and in your browser.

## Session authentication

Use the same origin for the browser and Laravel in production. Set
`APP_URL` to the public HTTPS origin and `SESSION_SECURE_COOKIE=true`.
When testing locally on a different first-party host or port, add that
host and port to `SANCTUM_STATEFUL_DOMAINS`.

React owns browser GET and HEAD requests for `/login` and `/register`. Vite
forwards `POST /login` and `POST /register` to Laravel on the same origin.
Production routing should keep the same method split and serve the SPA entry
point for storefront routes, including direct navigation and reloads.

With native Fetch, send `Accept: application/json` and use same-origin
credentials. First call `GET /sanctum/csrf-cookie`. For each POST, read
the current `XSRF-TOKEN` cookie, decode it with `decodeURIComponent`,
and send it in the `X-XSRF-TOKEN` header. Read it again after signup,
login, or logout because these operations regenerate the CSRF token.
Send JSON bodies with `Content-Type: application/json`.

| Request | Successful response |
| --- | --- |
| `POST /register` with `name`, `email`, `password`, and `password_confirmation` | `201` with `id`, `name`, and `email`, plus an authenticated session |
| `POST /login` with `email` and `password` | `204` with an authenticated session |
| `GET /api/user` | `200` with `id`, `name`, and `email` |
| `POST /logout` | `204` after invalidating the session |

Validation errors and invalid credentials return `422`. Requests
without an authenticated session return `401` on protected routes.
Signed-in users receive `409` when they try to register or log in.
Laravel returns `419` when CSRF token validation fails and `429`
when a rate limit is reached.

## Demo data

From `backend/`, point Laravel at an empty PostgreSQL database and set
`DEMO_ACCOUNT_PASSWORD` in your local `.env` or process environment. Choose a
unique password for the demo. When Laravel's configuration is cached, set the
variable in the process environment.

```powershell
php artisan migrate
php artisan db:seed
```

The reviewer account is `reviewer@example.test` with the password you set.
Share the password through the reviewer handoff. The variable is needed only
when seeding. Changing it later does not change the stored password.

On the first hosted demo deployment, set `DEMO_ACCOUNT_PASSWORD` in the
hosting environment and run `php artisan migrate --force` followed by
`php artisan db:seed --force` from the backend. Run seeding as a one-time
setup step. The seeder refuses to write if any of the marketplace tables
already contain data.

The dataset includes 44 products, three sellers, four homepage campaigns, and
14 completed orders. Each platform has Global and Europe listings. Repeated
titles across platforms and regions support search and filter checks, and 44
listings fill three catalog pages at the default page size of 20.
Completed orders leave 15 distinct products with sales and available stock,
filling the Best sellers rail. The deals grid shows five products.
Terraria starts without stock and Portal 2 is sold out through a past order.
Hollow Knight and Marvel’s Spider-Man 2 each have one purchasable key left.
Hades II's cheapest offer is sold out, with stock available from other sellers.
The original stock examples refer to the Steam Global, Nintendo Switch Europe,
and PlayStation Europe listings. For Steam price filters, Hollow Knight and
Celeste tie at €9.99 and Disco Elysium sits at €10.00.
All prices and keys are for demonstration. Catalog variants share one original
WebP cover per title, and the four homepage banners link to platform catalog URLs.
The [frontend design reference](docs/frontend-design-reference.md) records the
artwork inventory and how it is displayed.

## Testing

Run `composer test` from `backend/` for the database-free backend suite.

Use database-free PHPUnit tests with mocks where appropriate. The Laravel test base class disables all database connections before service providers boot, so an accidental database call fails before it can connect. PHPUnit uses a separate configuration cache path from the development app.

To run the same database-free suite in Docker, use
`docker compose run --build --rm --no-deps backend composer test`.

Run the opt-in PostgreSQL suite from the repository root in PowerShell. It covers
registration, session authentication, cache headers, order ownership, checkout,
idempotency, concurrent purchases, and rollback.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/test-postgres.ps1
```

The execution policy flag applies to this PowerShell process. To select a test,
append PHPUnit arguments such as `--filter AccountTest`. Each run uses a separate
Compose project and tears it down in a `finally` block, including after a test
failure. The runner and disposable PostgreSQL 17 database use a private internal
network, dedicated credentials, and no published ports. The suite checks the
live database and login before migrations and fixture cleanup, and checkout
workers verify their own connections before making requests.

### Frontend tests

From `frontend/`, install the locked dependencies and run the database-free
Vitest and React Testing Library suite. It exercises authentication, cart
preview and persistence, checkout recovery, and protected order history.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run typecheck:test
npm.cmd run lint
npm.cmd run build
```

Use `npm.cmd run test:watch` while editing the tests.

### Browser purchase tests

From `frontend/`, install Playwright's matching Chromium browser once after
installing the npm dependencies or updating Playwright.

```powershell
npx.cmd playwright install chromium
```

With Docker running, execute the browser suite from the repository root.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/test-e2e.ps1
```

The runner starts an isolated Compose project and binds the test storefront to
`http://127.0.0.1:5187`. Keep that port free. Laravel validates the database
identity before migrating and seeding two products with fictional keys. The
database uses temporary storage on a private network, and each run removes its
containers, networks, volumes, and project images. The Docker and native
development databases can stay running.

Playwright runs the guest-to-purchase journey and checkout replay in Chromium.
Pass `--headed` to the runner to watch the browser, or pass `--grep` with a test
name to select a journey. Failure traces are saved under
`frontend/test-results/`. See the [API reference](docs/api.md) for the frontend
contract.

## Production deployment

Open the [live marketplace on Render](https://eneba-marketplace-rw13.onrender.com).

See the [Render deployment runbook](docs/deployment.md) for dashboard setup,
runtime settings, and verification. Run `node scripts/test-production.mjs`
from the repository root to verify the production image with disposable PostgreSQL.
