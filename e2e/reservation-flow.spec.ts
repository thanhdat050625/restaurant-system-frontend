import { test, expect } from '@playwright/test';
import { setupApiMocks } from './fixtures/apiMocks';

const isLiveMode = process.env.E2E_LIVE === '1';

test.describe('Online Table Reservation Flow (UC10, UC13, UC14)', () => {
  test('completes 4-step reservation workflow with optimistic table hold and pre-order option', async ({ page }) => {
    test.skip(isLiveMode, 'Write/POST reservation E2E runs against mocked CI server to avoid polluting live DB');

    await setupApiMocks(page, { initialRole: 'USER' });

    await page.goto('/reservation');
    await expect(page.getByText('FoodHub Thủ Đức').first()).toBeVisible();

    // Bước 1: Chọn khung giờ khả dụng và chuyển sang chọn bàn
    const slotBtn = page.getByRole('button', { name: '18:00' });
    await expect(slotBtn).toBeVisible();
    await slotBtn.click();

    await page.getByRole('button', { name: /Tiếp theo: Chọn bàn trên sơ đồ/i }).click();

    // Bước 2: Chọn bàn B101 trực tiếp trên sơ đồ (Optimistic UI) hoặc bỏ qua
    await expect(page.getByText('B101').first()).toBeVisible();
    await page.getByText('B101').first().click();
    await expect(page.getByText(/Đã chọn.*1 bàn/i).first()).toBeVisible();

    await page.getByRole('button', { name: /Tiếp tục với 1 bàn/i }).click();

    // Bước 3: Chọn món đặt trước
    await expect(page.getByText('Bò Lúc Lắc Khoai Tây').first()).toBeVisible();
    await page.getByRole('button', { name: 'Thêm Bò Lúc Lắc Khoai Tây' }).click();
    await page.getByRole('button', { name: /Tiếp tục \(1 món\)/i }).click();

    // Bước 4: Xác nhận thông tin liên hệ và thanh toán cọc online
    const depositGroup = page.getByRole('group', { name: /Thanh toán tiền cọc món ăn/i });
    await expect(depositGroup.getByText('Tại nhà hàng')).toHaveCount(0);
    await expect(depositGroup.getByAltText('MoMo')).toBeVisible();
    await expect(depositGroup.getByAltText('SePay')).toBeVisible();
    const submitBtn = page.getByRole('button', { name: /Thanh toán cọc/i });
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    await expect(page.getByText('RES-20261213-E2E1')).toBeVisible();
  });
});
