<?php

namespace Tests\\Feature;

use App\\Models\\User;
use App\\Notifications\\SystemActivityNotification;
use Database\\Seeders\\PermissionSeeder;
use Illuminate\\Foundation\\Testing\\RefreshDatabase;
use Tests\\TestCase;

class NotificationDeliveryIntegrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(PermissionSeeder::class);
    }

    public function test_notification_feed_is_paginated_and_never_exposes_another_users_notifications(): void
    {
        $user = User::factory()->create();
        $user->assignRole('viewer');
        $other = User::factory()->create();
        $other->assignRole('viewer');

        for ($index = 1; $index <= 12; $index++) {
            $user->notify(new SystemActivityNotification(
                "Notification {$index}",
                'A private activity.',
                'system.activity',
                'System',
            ));
        }

        $other->notify(new SystemActivityNotification(
            'Another user private notification',
            'This must not appear in the feed.',
            'system.activity',
            'System',
        ));

        $firstPage = $this->actingAs($user)->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonPath('meta.total', 12)
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('unread_count', 12);

        $this->assertStringNotContainsString(
            'Another user private notification',
            $firstPage->getContent(),
        );

        $this->getJson('/api/notifications?page=2')
            ->assertOk()
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonCount(2, 'data');
    }

    public function test_marking_a_notification_as_read_is_idempotent_and_scoped_to_the_owner(): void
    {
        $owner = User::factory()->create();
        $owner->assignRole('viewer');
        $other = User::factory()->create();
        $other->assignRole('viewer');

        $owner->notify(new SystemActivityNotification('Owned', 'Owned item.', 'test', 'System'));
        $other->notify(new SystemActivityNotification('Private', 'Private item.', 'test', 'System'));
        $ownedId = $owner->notifications()->value('id');
        $privateId = $other->notifications()->value('id');

        $this->actingAs($owner)->patchJson("/api/notifications/{$ownedId}/read")->assertOk();
        $readAt = $owner->notifications()->whereKey($ownedId)->value('read_at');
        $this->assertNotNull($readAt);

        $this->patchJson("/api/notifications/{$ownedId}/read")->assertOk();
        $this->assertSame(
            $readAt,
            $owner->notifications()->whereKey($ownedId)->value('read_at'),
        );

        $this->patchJson("/api/notifications/{$privateId}/read")->assertNotFound();
        $this->assertNull($other->notifications()->whereKey($privateId)->value('read_at'));
    }

    public function test_read_all_changes_only_the_authenticated_users_unread_notifications(): void
    {
        $user = User::factory()->create();
        $user->assignRole('viewer');
        $other = User::factory()->create();
        $other->assignRole('viewer');

        $user->notify(new SystemActivityNotification('Unread', 'Unread item.', 'test', 'System'));
        $other->notify(new SystemActivityNotification('Other', 'Other item.', 'test', 'System'));
        $otherId = $other->notifications()->value('id');

        $this->actingAs($user)->postJson('/api/notifications/read-all')->assertOk();

        $this->assertSame(0, $user->unreadNotifications()->count());
        $this->assertNull($other->notifications()->whereKey($otherId)->value('read_at'));
    }

    public function test_each_notification_category_obeys_its_own_recipient_preference(): void
    {
        $user = User::factory()->create([
            'notification_preferences' => [
                'user_activity' => false,
                'access_changes' => false,
                'system_updates' => true,
            ],
        ]);

        $this->assertSame([], (new SystemActivityNotification(
            'User created', 'A user was created.', 'user.created', 'Admin',
        ))->via($user));

        $this->assertSame([], (new SystemActivityNotification(
            'Role changed', 'A role changed.', 'user.roles.updated', 'Admin',
        ))->via($user));

        $this->assertSame(['database', 'broadcast'], (new SystemActivityNotification(
            'System update', 'A system update occurred.', 'system.maintenance', 'System',
        ))->via($user));
    }

    public function test_broadcast_payload_contains_the_same_safe_notification_data_as_the_database_payload(): void
    {
        $user = User::factory()->make();
        $notification = new SystemActivityNotification(
            'User updated',
            'A user profile was updated.',
            'user.updated',
            'Admin',
            '/users',
        );

        $expected = [
            'title' => 'User updated',
            'message' => 'A user profile was updated.',
            'event' => 'user.updated',
            'actor' => 'Admin',
            'action_url' => '/users',
        ];

        $this->assertSame($expected, $notification->toArray($user));
        $this->assertSame($expected, $notification->toBroadcast($user)->data);
    }
}
