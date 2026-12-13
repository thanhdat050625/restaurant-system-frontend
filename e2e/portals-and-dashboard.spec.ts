import { test, expect } from '@playwright/test';
import { setupApiMocks } from './fixtures/apiMocks';

const isLiveMode = process.env.E2E_LIVE === '1';

test.describe('Kitchen KDS & Admin Revenue Dashboard Portals (UC21, UC30)', () => {
  test.skip(isLiveMode, 'Authenticated portal fixtures run in isolated CI mode');

  test('loads Kitchen KDS queue and renders active dine-in batch items', async ({ page }) => {
    await setupApiMocks(page, { initialRole: 'KITCHEN' });
    await page.goto('/kitchen');

    await expect(page.getByText('B101').first()).toBeVisible();
    await expect(page.getByText('Bò Lúc Lắc Khoai Tây').first()).toBeVisible();
  });

  test('loads Admin Dashboard and displays revenue overview KPIs', async ({ page }) => {
    await setupApiMocks(page, { initialRole: 'ADMIN' });
    await page.goto('/admin');

    await expect(page.getByRole('heading', { name: 'Tổng Quan Hệ Thống' })).toBeVisible();
    await expect(page.locator('button, p, span, td, h3, h4, div').filter({ hasText: /^FoodHub Thủ Đức$/ }).first()).toBeVisible();
    await expect(page.getByText(/42/).first()).toBeVisible();
  });
});
