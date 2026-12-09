<?php

namespace Tests\Postgres;

use App\Models\User;
use Database\Seeders\MarketplaceDemoSeeder;
use Illuminate\Support\Env;
use Illuminate\Support\Facades\Hash;

class AccountTest extends PostgresTestCase
{
    public function test_csrf_error_on_account_write_sends_no_store(): void
    {
        // Laravel normally bypasses CSRF verification during PHPUnit requests.
        $this->app->instance('env', 'local');

        $this->postJson('/login', ['email' => 'customer@example.test', 'password' => 'ordinary-password'])
            ->assertStatus(419)->assertJsonPath('code', 'csrf_token_mismatch')
            ->assertHeader('Cache-Control', 'no-store, private');
    }

    public function test_normal_account_flow_sends_no_store_on_success_and_errors(): void
    {
        $email = 'customer@example.test';
        $password = 'ordinary-password';
        $cacheControl = 'no-store, private';

        $this->postJson('/register', ['email' => $email])
            ->assertUnprocessable()->assertJsonValidationErrors('password')->assertHeader('Cache-Control', $cacheControl);
        $this->postJson('/register', [
            'name' => 'Customer',
            'email' => ' Customer@Example.Test ',
            'password' => $password,
            'password_confirmation' => $password,
        ])->assertCreated()->assertJsonPath('email', $email)->assertHeader('Cache-Control', $cacheControl);
        $this->getJson('/api/user')->assertOk()->assertJsonPath('email', $email)
            ->assertJsonMissingPath('password')->assertHeader('Cache-Control', $cacheControl);
        $this->postJson('/login', compact('email', 'password'))->assertConflict()
            ->assertJsonPath('code', 'already_signed_in')->assertHeader('Cache-Control', $cacheControl);
        $this->postJson('/logout')->assertNoContent()->assertHeader('Cache-Control', $cacheControl);
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/user')->assertUnauthorized()->assertHeader('Cache-Control', $cacheControl);
        $this->postJson('/logout')->assertUnauthorized()->assertHeader('Cache-Control', $cacheControl);
        $this->postJson('/login', ['email' => $email, 'password' => 'incorrect'])
            ->assertUnprocessable()->assertJsonPath('code', 'invalid_credentials')->assertHeader('Cache-Control', $cacheControl);
        $this->postJson('/login', compact('email', 'password'))->assertNoContent()->assertHeader('Cache-Control', $cacheControl);
        $this->getJson('/api/user')->assertOk()->assertJsonPath('email', $email);
        $settings = $this->getJson('/api/settings')->assertOk();
        self::assertFalse($settings->headers->hasCacheControlDirective('no-store'));
    }

    public function test_registration_treats_a_bcrypt_hash_as_literal_password_text(): void
    {
        $password = Hash::make('different-password');
        $email = 'hash-shaped@example.test';

        $this->postJson('/register', [
            'name' => 'Customer',
            'email' => $email,
            'password' => $password,
            'password_confirmation' => $password,
        ])->assertCreated();

        $stored = User::where('email', $email)->firstOrFail()->password;
        self::assertNotSame($password, $stored);
        self::assertTrue(Hash::check($password, $stored));

        $this->postJson('/logout')->assertNoContent();
        $this->postJson('/login', ['email' => $email, 'password' => 'different-password'])
            ->assertUnprocessable()->assertJsonPath('code', 'invalid_credentials');
        $this->postJson('/login', compact('email', 'password'))->assertNoContent();
    }

    public function test_demo_seeder_and_user_factory_still_store_working_password_hashes(): void
    {
        $password = 'fixture-reviewer-password';
        $environment = Env::getRepository();
        $environment->set('DEMO_ACCOUNT_PASSWORD', $password);

        try {
            $this->seed(MarketplaceDemoSeeder::class);
        } finally {
            $environment->clear('DEMO_ACCOUNT_PASSWORD');
        }

        $reviewer = User::where('email', 'reviewer@example.test')->firstOrFail();
        self::assertTrue(Hash::check($password, $reviewer->password));
        self::assertTrue(Hash::check('password', User::factory()->create()->password));
    }
}
