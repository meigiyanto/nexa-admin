import { expect, test } from '@playwright/test';

const unauthenticated = { message: 'Unauthenticated.' };
const authenticated = { user: { id: 1, name: 'Admin', email: 'admin@example.com' }, roles: ['admin'], permissions: ['dashboard.view'] };

test.beforeEach(async ({ page }) => {
    await page.route('https://**', route => route.abort());
    await page.route('**/api/user', route => route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify(unauthenticated) }));
});

test('login page renders and links to password recovery', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await expect(page.getByLabel('Email address')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    await page.getByRole('link', { name: 'Forgot password?' }).click();
    await expect.poll(() => page.url()).toContain('/forgot-password');
    await expect(page.getByRole('heading', { name: 'Forgot password?' })).toBeVisible();
});

test('login page follows the saved interface language', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('nexa-locale', 'id'));
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Selamat datang kembali' })).toBeVisible();
    await expect(page.getByText('Alamat email')).toBeVisible();
});

test('login transitions to two-factor challenge and submits the code', async ({ page }) => {
    let isAuthenticated = false;
    await page.unroute('**/api/user');
    await page.route('**/api/user', route => route.fulfill({
        status: isAuthenticated ? 200 : 401,
        contentType: 'application/json',
        body: JSON.stringify(isAuthenticated ? authenticated : unauthenticated),
    }));
    await page.route('**/sanctum/csrf-cookie', route => route.fulfill({ status: 204, body: '' }));
    await page.route('**/api/login', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ requires_two_factor: true }) }));
    await page.route('**/api/login/two-factor', async route => {
        isAuthenticated = true;
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Authenticated.' }) });
    });
    await page.goto('/login');
    await page.getByLabel('Email address').fill('admin@example.com');
    await page.getByLabel('Password').fill('password123');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: 'Verify your identity' })).toBeVisible();
    await page.getByLabel('Authentication code').fill('123456');
    await page.getByRole('button', { name: 'Verify and sign in' }).click();
    await expect.poll(() => page.url()).toContain('/dashboard');
});

test('profile security settings mount without React hook runtime errors', async ({ page }) => {
    const pageErrors = [];
    await page.route('**/api/user', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(authenticated) }));
    await page.route('**/api/dashboard', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ stats: {}, chart: [], recent_users: [] }) }));
    await page.route('**/api/settings', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ localization_preferences: {} }) }));
    await page.route('**/api/security/sessions', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ sessions: [] }) }));
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
    await page.getByRole('button', { name: /Admin/ }).click();
    await page.getByRole('menuitem', { name: 'My Profile' }).click();
    await expect(page.getByRole('heading', { name: 'Two-factor authentication' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Active sessions' })).toBeVisible();
    expect(pageErrors).toEqual([]);
});


test('New Role button opens and closes the role creation form', async ({ page }) => {
    const permissions = ['dashboard.view', 'roles.view', 'roles.create', 'roles.update', 'permissions.view'];
    const user = { user: { id: 1, name: 'Admin', email: 'admin@example.com' }, roles: ['admin'], permissions };
    await page.unroute('**/api/user');
    await page.route('**/api/user', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(user) }));
    await page.route('**/api/dashboard', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ stats: {}, chart: [], recent_users: [] }) }));
    await page.route('**/api/settings', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ localization_preferences: {} }) }));
    await page.route('**/api/roles', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: [] }) }));
    await page.route('**/api/permissions', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: [] }) }));
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
    await page.getByRole('button', { name: 'Roles' }).click();
    await expect(page.getByRole('heading', { name: 'Roles & Permissions' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Create Role' })).toHaveCount(0);
    await page.getByRole('button', { name: 'New Role' }).click();
    await expect(page.getByRole('heading', { name: 'Create Role' })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('heading', { name: 'Create Role' })).toHaveCount(0);
});

test('password reset page renders the token form and pre-fills email', async ({ page }) => {
    await page.goto('/reset-password/example-token?email=admin%40example.com');
    await expect(page.getByRole('heading', { name: 'Set a new password' })).toBeVisible();
    await expect(page.getByLabel('Email address')).toHaveValue('admin@example.com');
    await expect(page.getByLabel('New password', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Confirm new password')).toBeVisible();
});
