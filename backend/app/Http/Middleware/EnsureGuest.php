<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureGuest
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user('web')) {
            return response()->json(['message' => 'You are already signed in.'], 409);
        }

        return $next($request);
    }
}
