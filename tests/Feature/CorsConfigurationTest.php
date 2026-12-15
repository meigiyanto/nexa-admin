<?php

namespace Tests\Feature;

use Tests\TestCase;

class CorsConfigurationTest extends TestCase
{
    public function test_broadcast_auth_preflight_allows_a_configured_frontend_origin(): void
    {
        config([
            'cors.paths' => ['api/*', 'broadcasting/auth', 'sanctum/csrf-cookie'],
            'cors.allowed_origins' => ['https://admin.example.com'],
            'cors.allowed_methods' => ['*'],
            'cors.allowed_headers' => ['*'],
            'cors.supports_credentials' => true,
        ]);

        $response = $this->call('OPTIONS', '/broadcasting/auth', [], [], [], [
            'HTTP_ORIGIN' => 'https://admin.example.com',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'content-type,x-xsrf-token,x-requested-with',
        ]);

        $response->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', 'https://admin.example.com')
            ->assertHeader('Access-Control-Allow-Credentials', 'true');
    }
}
