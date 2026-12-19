import { test, expect } from '@playwright/test';
import { setupApiMocks } from './fixtures/apiMocks';

const isLiveMode = process.env.E2E_LIVE === '1';

const getTomorrowIso = () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
  const day = String(tomorrow.getDate()).padStart(2, '0');
  return `${tomorrow.getFullYear()}-${month}-${day}`;
};

test.describe('Core Restaurant Operations (FE-2)', () => {
  test.skip(isLiveMode, 'Stateful operational E2E suite runs against mocked CI server');

  test('staff checks in a confirmed reservation and sees seated status', async ({ page }) => {
    await setupApiMocks(page, { initialRole: 'STAFF' });
    await page.goto('/staff/reservations');

    await expect(page.getByText('RES-CHECKIN-01')).toBeVisible();
    await page.getByRole('button', { name: 'Vào bàn' }).first().click();

    await expect(page.getByText(/Khách đã vào bàn B101/i)).toBeVisible();
  });

  test('staff settles an invoice deducting the customer deposit', async ({ page }) => {
    await setupApiMocks(page, { initialRole: 'STAFF' });
    await page.goto('/staff/reservations');

    await expect(page.getByText('RES-SETTLE-01')).toBeVisible();
    await page.getByRole('button', { name: 'Quyết toán' }).first().click();

    await expect(page.getByText('Tiền cọc món đã cấn trừ:')).toBeVisible();
    await expect(page.getByText(/100\.000/).first()).toBeVisible();
    await expect(page.getByText(/260\.000/).first()).toBeVisible();

    await page.getByRole('button', { name: /Xác nhận thu/i }).click();
    await expect(page.getByText('Hóa đơn đã được quyết toán hoàn tất')).toBeVisible();
  });

  test('customer orders food via table QR and requests bill checkout', async ({ page }) => {
    await setupApiMocks(page, { initialRole: null });
    await page.goto('/table-order/table-1');

    await expect(page.getByText('B101').first()).toBeVisible();
    await expect(page.getByText('Bò Lúc Lắc Khoai Tây').first()).toBeVisible();

    await page.getByRole('button', { name: 'Thêm' }).first().click();
    await page.getByRole('button', { name: /Xem & Gửi Bếp/i }).click();
    await page.getByPlaceholder(/Tên khách hàng/i).fill('Khách QR E2E');
    await page.getByRole('button', { name: 'Gửi Xuống Bếp' }).click();

    await expect(page.getByText(/Đã gửi đợt #1 \(1 món\) xuống nhà bếp!/i)).toBeVisible();
    await expect(page.getByText('INV-QR-01').first()).toBeVisible();

    await page.getByRole('button', { name: 'Yêu Cầu Thanh Toán' }).click();
    await page.getByRole('button', { name: 'Gửi yêu cầu thanh toán' }).click();
    await expect(page.getByText(/Chờ nhân viên thu tiền/i)).toBeVisible();
  });

  test('customer places a pickup takeaway order from menu to checkout', async ({ page }) => {
    await setupApiMocks(page, { initialRole: 'USER' });
    await page.goto('/menu?branchId=branch-e2e-1');

    const addBtn = page.getByRole('button', { name: 'Thêm vào giỏ' }).first();
    await expect(addBtn).toBeVisible();
    await addBtn.click();

    await page.goto('/cart');
    await expect(page.getByRole('heading', { name: 'Giỏ Hàng' })).toBeVisible();
    await page.getByRole('link', { name: /Tiến hành đặt món|Thanh toán|Đặt món/i }).click();

    await expect(page.getByRole('heading', { name: /Xác Nhận Đặt Món Mang Về/i })).toBeVisible();
    await page.locator('input[type="date"]').fill(getTomorrowIso());

    const submitBtn = page.getByRole('button', { name: /Đặt món \(/i });
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    await expect(page.getByText('PK-2026-E2E1')).toBeVisible();
    await expect(page.getByText('Đặt Món Thành Công!')).toBeVisible();
  });
});
