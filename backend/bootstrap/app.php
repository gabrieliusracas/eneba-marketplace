<?php

use App\Http\Middleware\EnsureGuest;
use App\Http\Middleware\PreventAccountCaching;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->prepend(PreventAccountCaching::class);
        $middleware->statefulApi();
        $middleware->redirectGuestsTo(fn () => null);
        $middleware->prependToPriorityList(ThrottleRequests::class, EnsureGuest::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $isApiRequest = fn (Request $request) => $request->is('api', 'api/*', 'register', 'login', 'logout');

        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $isApiRequest($request) || $request->expectsJson(),
        );

        $exceptions->respond(function (Response $response, Throwable $exception, Request $request) use ($isApiRequest): Response {
            if (! $isApiRequest($request) || ! $response instanceof JsonResponse) {
                return $response;
            }

            $status = $response->getStatusCode();
            if ($status >= 500) {
                return $response->setData(['code' => 'server_error', 'message' => 'Something went wrong. Please try again.']);
            }

            $data = $response->getData(true);
            $data['code'] ??= match ($status) {
                401 => 'unauthenticated',
                403 => 'forbidden',
                404 => 'not_found',
                419 => 'csrf_token_mismatch',
                422 => 'validation_failed',
                429 => 'rate_limited',
                default => 'request_failed',
            };

            if ($status === 404) {
                $data['message'] = 'The requested resource was not found.';
            }

            unset($data['exception'], $data['file'], $data['line'], $data['trace']);

            return $response->setData($data);
        });
    })->create();
