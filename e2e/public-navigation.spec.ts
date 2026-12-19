import { test, expect } from '@playwright/test';
import { setupApiMocks } from './fixtures/apiMocks';

const isLiveMode = process.env.E2E_LIVE === '1';

test.describe('Public Navigation, Theme & Responsive Layout (UC08, UC09, COMP-01)', () => {
  test.beforeEach(async ({ page }) => {
    if (!isLiveMode) {
      await setupApiMocks(page, { initialRole: null });
    }
  });

  test('renders home page cleanly without fatal runtime errors or horizontal overflow', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await expect(page).toHaveTitle(/FoodHub/i);
    await expect(page.locator('header')).toBeVisible();
    if (!isLiveMode) {
      const categoryHeading = page.getByRole('heading', { name: /Khám Phá Danh Mục/i });
      await categoryHeading.scrollIntoViewIfNeeded();
      await expect(page.locator('section').getByText('Món Chính').first()).toBeVisible();

      const featuredHeading = page.getByRole('heading', { name: /Thực Đơn Đặc Sắc/i });
      await featuredHeading.scrollIntoViewIfNeeded();
      await expect(page.locator('section').getByText('Bò Lúc Lắc Khoai Tây').first()).toBeVisible();
    }

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);
    expect(pageErrors).toEqual([]);
  });

  test('toggles light/dark theme cleanly on html root element', async ({ page }) => {
    await page.goto('/');
    const initialDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));

    // Nút toggle theme nằm ngay trước link Giỏ hàng trong Header
    const themeBtn = page.locator('header button').filter({ has: page.locator('svg') }).first();
    await themeBtn.click();

    const afterDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    expect(afterDark).toBe(!initialDark);
  });

  test('navigates to Branches and Menu pages and renders fetched catalog data', async ({ page }) => {
    await page.goto('/branches');
    await expect(page.getByRole('heading', { name: /Chi nhánh/i }).first()).toBeVisible();
    if (!isLiveMode) {
      await expect(page.getByText('FoodHub Thủ Đức').first()).toBeVisible();
      await expect(page.getByText('FoodHub Quận 1').first()).toBeVisible();
    }

    await page.goto('/menu');
    await expect(
      page.getByRole('button', { name: /Xem chi tiết|Thêm vào giỏ|Tạm hết hôm nay/i }).first(),
    ).toBeVisible();
    if (!isLiveMode) {
      await expect(page.getByText('Bò Lúc Lắc Khoai Tây').first()).toBeVisible();
    }

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);
  });
});
