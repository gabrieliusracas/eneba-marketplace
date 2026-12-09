<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class PreventAccountCaching
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($request->is('api/user', 'api/orders', 'api/orders/*', 'api/checkout')
            || ($request->isMethod('POST') && $request->is('register', 'login', 'logout'))) {
            $response->headers->set('Cache-Control', 'private, no-store');
        }

        return $response;
    }
}
