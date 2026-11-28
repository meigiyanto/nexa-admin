<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\SystemActivityNotification;
use Database\Seeders\PermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Tests\TestCase;

class NotificationCenterTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(PermissionSeeder::class);
    }

    public function test_user_with_notification_permission_can_list_own_notifications(): void
    {
        $user = User::factory()->create();
        $user->assignRole('viewer');
        $user->notify(new SystemActivityNotification(
            'Account created', 'A new account was created.', 'user.created', 'System',
        ));

        $this->actingAs($user)->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonPath('unread_count', 1)
            ->assertJsonPath('data.0.data.title', 'Account created');
    }

    public function test_user_without_notification_permission_cannot_access_notifications(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->getJson('/api/notifications')->assertForbidden();
    }

    public function test_user_can_mark_one_and_all_notifications_as_read(): void
    {
        $user = User::factory()->create();
        $user->assignRole('viewer');
        $first = $user->notify(new SystemActivityNotification(
            'First', 'First notification.', 'test', 'System',
        ));
        $second = $user->notify(new SystemActivityNotification(
            'Second', 'Second notification.', 'test', 'System',
        ));
        $ids = $user->notifications()->latest()->pluck('id');

        $this->actingAs($user)->patchJson("/api/notifications/{$ids[0]}/read")->assertOk();
        $this->assertNotNull($user->notifications()->whereKey($ids[0])->first()->read_at);

        $this->postJson('/api/notifications/read-all')->assertOk();
        $this->assertSame(0, $user->unreadNotifications()->count());
    }

    public function test_user_can_delete_only_their_own_notification(): void
    {
        $owner = User::factory()->create();
        $owner->assignRole('viewer');
        $other = User::factory()->create();
        $other->assignRole('viewer');
        $other->notify(new SystemActivityNotification(
            'Private', 'Private notification.', 'test', 'System',
        ));
        $id = $other->notifications()->value('id');

        $this->actingAs($owner)->deleteJson("/api/notifications/{$id}")->assertNotFound();
        $this->assertDatabaseHas('notifications', ['id' => $id]);
    }

    public function test_admin_can_clear_their_own_notification_inbox(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $admin->notify(new SystemActivityNotification(
            'First', 'First notification.', 'test', 'System',
        ));

        $this->actingAs($admin)->deleteJson('/api/notifications')->assertOk();
        $this->assertSame(0, $admin->notifications()->count());
    }

    public function test_viewer_cannot_clear_all_notifications(): void
    {
        $viewer = User::factory()->create();
        $viewer->assignRole('viewer');
        $viewer->notify(new SystemActivityNotification(
            'First', 'First notification.', 'test', 'System',
        ));

        $this->actingAs($viewer)->deleteJson('/api/notifications')->assertForbidden();
        $this->assertSame(1, $viewer->notifications()->count());
    }

    public function test_user_can_delete_their_own_notification(): void
    {
        $user = User::factory()->create();
        $user->assignRole('viewer');
        $user->notify(new SystemActivityNotification(
            'First', 'First notification.', 'test', 'System',
        ));
        $id = $user->notifications()->value('id');

        $this->actingAs($user)->deleteJson("/api/notifications/{$id}")->assertOk();
        $this->assertDatabaseMissing('notifications', ['id' => $id]);
    }

    public function test_creating_a_user_notifies_other_active_notification_recipients(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $recipient = User::factory()->create();
        $recipient->assignRole('viewer');

        $this->actingAs($admin)->postJson('/api/users', [
            'name' => 'New Member',
            'email' => 'notification-member@example.com',
            'password' => 'password123',
            'status' => 'active',
        ])->assertCreated();

        $this->assertDatabaseHas('notifications', [
            'notifiable_id' => $recipient->id,
            'type' => SystemActivityNotification::class,
        ]);
        $this->assertSame(0, $admin->notifications()->count());
    }

    public function test_assigning_roles_notifies_notification_recipients(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $recipient = User::factory()->create();
        $recipient->assignRole('viewer');
        $target = User::factory()->create();

        $this->actingAs($admin)->putJson("/api/users/{$target->id}/roles", [
            'roles' => ['editor'],
        ])->assertOk();

        $this->assertDatabaseHas('notifications', [
            'notifiable_id' => $recipient->id,
            'type' => SystemActivityNotification::class,
        ]);
    }

    public function test_system_activity_notification_includes_its_action_url(): void
    {
        $user = User::factory()->make();
        $notification = new SystemActivityNotification(
            'User created',
            'A user was created.',
            'user.created',
            'Admin',
            '/users',
        );

        $this->assertSame('/users', $notification->toArray($user)['action_url']);
    }

    public function test_system_activity_notifications_are_persisted_and_broadcast(): void
    {
        $user = User::factory()->make();
        $notification = new SystemActivityNotification(
            'Realtime update', 'A new activity occurred.', 'test.realtime', 'System',
        );

        $this->assertSame(['database', 'broadcast'], $notification->via($user));
        $this->assertInstanceOf(BroadcastMessage::class, $notification->toBroadcast($user));
    }

    public function test_unread_count_endpoint_tracks_only_unread_notifications(): void
    {
        $user = User::factory()->create();
        $user->assignRole('viewer');
        $user->notify(new SystemActivityNotification(
            'First', 'First notification.', 'test', 'System',
        ));
        $user->notify(new SystemActivityNotification(
            'Second', 'Second notification.', 'test', 'System',
        ));
        $secondId = $user->notifications()->where('data->title', 'Second')->value('id');

        $this->actingAs($user)->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('unread_count', 2);

        $firstId = $user->notifications()->where('data->title', 'First')->value('id');
        $this->patchJson("/api/notifications/{$firstId}/read")->assertOk();

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('unread_count', 1);

        $this->deleteJson('/api/notifications/'.$secondId)->assertOk();

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('unread_count', 0);
    }
}
