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

## Testing

Run `composer test` from `backend/` and `npm.cmd run lint` and `npm.cmd run build` from `frontend/`.

Use database-free PHPUnit tests with mocks where appropriate. The Laravel test base class disables all database connections before service providers boot, so an accidental database call fails before it can connect. PHPUnit uses a separate configuration cache path from the development app.

Use the local PostgreSQL development database for manual testing with realistic seed data once marketplace seeders are implemented. Revisit automated database integration tests as needed.
