<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LoginRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $email = $this->input('email');

        if (is_string($email)) {
            $this->merge(['email' => Str::lower(trim($email))]);
        }
    }

    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'string', 'max:72'],
        ];
    }

    protected function passedValidation(): void
    {
        $password = $this->validated('password');

        if (strlen($password) > 72 || str_contains($password, "\0")) {
            throw ValidationException::withMessages(['email' => __('auth.failed')]);
        }
    }
}
