<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(PermissionSeeder::class);

        $email = config('bootstrap.admin.email');
        $password = config('bootstrap.admin.password');

        if (! $email || ! $password) {
            return;
        }

        $admin = User::firstOrCreate(
            ['email' => $email],
            [
                'name' => config('bootstrap.admin.name', 'Administrator'),
                'password' => $password,
                'status' => 'active',
            ],
        );

        // Never elevate an existing account merely because its email matches
        // the bootstrap address. Only the account created by this seeder is
        // granted the initial administrator role.
        if ($admin->wasRecentlyCreated) {
            $admin->assignRole('admin');
        }
    }
}
