<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $attributes = $request->validated();
        $attributes['password'] = Hash::make($attributes['password']);

        try {
            $user = User::create($attributes);
        } catch (UniqueConstraintViolationException $exception) {
            // A concurrent registration can insert the email after validation.
            if (! User::where('email', $attributes['email'])->exists()) {
                throw $exception;
            }

            throw ValidationException::withMessages(['email' => __('validation.unique', ['attribute' => 'email'])]);
        }

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return response()->json($user->only(['id', 'name', 'email']), 201);
    }

    public function login(LoginRequest $request): Response|JsonResponse
    {
        $credentials = $request->validated();
        $password = $credentials['password'];
        if (strlen($password) > 72 || str_contains($password, "\0") || ! Auth::guard('web')->attempt($credentials)) {
            return response()->json([
                'code' => 'invalid_credentials',
                'message' => __('auth.failed'),
            ], 422);
        }

        $request->session()->regenerate();

        return response()->noContent();
    }

    public function logout(Request $request): Response
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }

    public function user(Request $request): JsonResponse
    {
        return response()->json($request->user()->only(['id', 'name', 'email']));
    }
}
