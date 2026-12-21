<?php

namespace App\Providers;

use App\Homepage\BannerBlockProvider;
use App\Homepage\BestSellerBlockProvider;
use App\Homepage\HomepageService;
use App\Homepage\PlatformShortcutBlockProvider;
use App\Homepage\UnderTenEurosBlockProvider;
use App\Support\CartLimits;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Foundation\Events\DiagnosingHealth;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use LogicException;
use RuntimeException;
use Throwable;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(HomepageService::class, fn ($app) => new HomepageService([
            $app->make(BannerBlockProvider::class),
            $app->make(PlatformShortcutBlockProvider::class),
            $app->make(BestSellerBlockProvider::class),
            $app->make(UnderTenEurosBlockProvider::class),
        ]));
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if ($this->app->isProduction()) {
            Event::listen(DiagnosingHealth::class, function (): void {
                try {
                    DB::selectOne('SELECT 1');
                } catch (Throwable) {
                    throw new RuntimeException('Database unavailable.');
                }
            });
        }

        foreach ([
            'marketplace.cart.max_offers' => CartLimits::MAX_OFFERS,
            'marketplace.cart.max_keys_per_offer' => CartLimits::MAX_KEYS_PER_OFFER,
        ] as $setting => $ceiling) {
            $limit = config($setting);

            if (! is_int($limit) || $limit < 1 || $limit > $ceiling) {
                throw new LogicException("$setting must be an integer between 1 and $ceiling.");
            }
        }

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
