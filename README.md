# Eneba Marketplace

Internship assignment for Eneba Intern 2027.

A digital marketplace application built with React,
TypeScript, Laravel, and PostgreSQL.

## Local development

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
npm.cmd run dev
```

Open the URL Vite prints, usually http://localhost:5173.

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

The dataset includes 18 products, three sellers, and six completed orders.
Terraria starts without stock and Portal 2 is sold out through a past order.
Hollow Knight and Marvel’s Spider-Man 2 each have one purchasable key left.
Hades II's cheapest offer is sold out, with stock available from other sellers.
All prices and keys are for demonstration. Image paths are placeholders for
future assets, and the banners target the planned catalog route.

## Testing

Run `composer test` from `backend/` and `npm.cmd run lint` and `npm.cmd run build` from `frontend/`.

Use database-free PHPUnit tests with mocks where appropriate. The Laravel test base class disables all database connections before service providers boot, so an accidental database call fails before it can connect. PHPUnit uses a separate configuration cache path from the development app.

Use the local PostgreSQL development database and the demo data above for manual testing. Revisit automated database integration tests as needed.
