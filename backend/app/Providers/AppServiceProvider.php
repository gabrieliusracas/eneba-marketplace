<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('registration', fn (Request $request) => Limit::perMinute(
            config('marketplace.rate_limits.registration.per_minute_per_ip'),
        )->by($request->ip()));

        RateLimiter::for('login', function (Request $request): array {
            $email = $request->input('email');
            $email = is_string($email) ? Str::lower(trim($email)) : '';

            return [
                Limit::perMinute(config('marketplace.rate_limits.login.per_minute_per_ip'))->by($request->ip()),
                Limit::perMinute(config('marketplace.rate_limits.login.per_minute_per_email_and_ip'))
                    ->by($email.'|'.$request->ip()),
            ];
        });
    }
}
