import { test, expect } from '@playwright/test';
import { setupApiMocks, MOCK_USERS } from './fixtures/apiMocks';

const isLiveMode = process.env.E2E_LIVE === '1';

test.describe('Authentication & 4-Role RBAC Route Guards (UC01, SEC-01)', () => {
  test.skip(isLiveMode, 'Mocked credential/RBAC suite runs in isolated CI mode');

  test('redirects unauthenticated users from protected and portal routes to /login', async ({ page }) => {
    await setupApiMocks(page, { initialRole: null });

    for (const protectedPath of ['/reservation', '/profile', '/staff', '/kitchen', '/admin']) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(/\/login$/);
    }
  });

  test('shows error message when login fails with invalid credentials', async ({ page }) => {
    await setupApiMocks(page, {
      initialRole: null,
      loginFailureMessage: 'Email hoặc mật khẩu không chính xác.',
    });

    await page.goto('/login');
    await page.locator('input[type="email"]').fill('sai@foodhub.vn');
    await page.locator('input[type="password"]').fill('WrongPass123');
    await page.getByRole('button', { name: 'Đăng nhập' }).click();

    await expect(page.getByText('Email hoặc mật khẩu không chính xác.')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('routes USER to / and blocks access to /admin and /kitchen', async ({ page }) => {
    await setupApiMocks(page, { initialRole: null });

    await page.goto('/login');
    await page.locator('input[type="email"]').fill(MOCK_USERS.USER.email);
    await page.locator('input[type="password"]').fill('ValidPass123!');
    await page.getByRole('button', { name: 'Đăng nhập' }).click();

    await expect(page).toHaveURL(/\/$/);

    await page.goto('/admin');
    await expect(page).not.toHaveURL(/\/admin$/);

    await page.goto('/kitchen');
    await expect(page).not.toHaveURL(/\/kitchen$/);
  });

  test('redirects ADMIN, STAFF, and KITCHEN directly to their role portals on login', async ({ page }) => {
    const roleCases = [
      { email: MOCK_USERS.ADMIN.email, expectedUrl: /\/admin$/ },
      { email: MOCK_USERS.STAFF.email, expectedUrl: /\/staff\/reservations$/ },
      { email: MOCK_USERS.KITCHEN.email, expectedUrl: /\/kitchen$/ },
    ];

    for (const tc of roleCases) {
      await setupApiMocks(page, { initialRole: null });
      await page.goto('/login');
      await page.locator('input[type="email"]').fill(tc.email);
      await page.locator('input[type="password"]').fill('ValidPass123!');
      await page.getByRole('button', { name: 'Đăng nhập' }).click();
      await expect(page).toHaveURL(tc.expectedUrl);
    }
  });
});
