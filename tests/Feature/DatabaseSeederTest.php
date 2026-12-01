<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\PermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class DatabaseSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(PermissionSeeder::class);
    }

    public function test_bootstrap_seeder_creates_a_new_administrator_from_explicit_configuration(): void
    {
        config([
            'bootstrap.admin.email' => 'bootstrap@example.com',
            'bootstrap.admin.password' => 'secure-bootstrap-password',
            'bootstrap.admin.name' => 'Bootstrap Admin',
        ]);

        $this->seed(DatabaseSeeder::class);

        $admin = User::where('email', 'bootstrap@example.com')->first();

        $this->assertNotNull($admin);
        $this->assertSame('Bootstrap Admin', $admin->name);
        $this->assertSame('active', $admin->status);
        $this->assertTrue($admin->hasRole('admin'));
        $this->assertTrue(Hash::check('secure-bootstrap-password', $admin->password));
    }

    public function test_bootstrap_seeder_does_not_promote_or_reset_an_existing_account(): void
    {
        $existingUser = User::factory()->create([
            'name' => 'Existing Member',
            'email' => 'existing@example.com',
            'password' => 'original-password',
            'status' => 'inactive',
        ]);
        $existingUser->assignRole('viewer');

        config([
            'bootstrap.admin.email' => 'existing@example.com',
            'bootstrap.admin.password' => 'different-bootstrap-password',
            'bootstrap.admin.name' => 'Bootstrap Admin',
        ]);

        $this->seed(DatabaseSeeder::class);

        $existingUser->refresh();

        $this->assertSame('Existing Member', $existingUser->name);
        $this->assertSame('inactive', $existingUser->status);
        $this->assertTrue($existingUser->hasRole('viewer'));
        $this->assertFalse($existingUser->hasRole('admin'));
        $this->assertTrue(Hash::check('original-password', $existingUser->password));
    }

    public function test_bootstrap_seeder_does_not_create_an_administrator_without_explicit_credentials(): void
    {
        config([
            'bootstrap.admin.email' => null,
            'bootstrap.admin.password' => null,
        ]);

        $this->seed(DatabaseSeeder::class);

        $this->assertDatabaseCount('users', 0);
    }
}
