import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PaymentResult } from './PaymentResult';
import { paymentService } from '../../services/paymentService';
import type { IPaymentTransaction } from '../../types/payment.type';

vi.mock('../../services/paymentService', () => ({
  paymentService: {
    verifyMomoReturn: vi.fn(),
    verifySepayReturn: vi.fn(),
    cancelPayment: vi.fn(),
  },
}));

const mockedVerifyMomo = vi.mocked(paymentService.verifyMomoReturn);
const mockedVerifySepay = vi.mocked(paymentService.verifySepayReturn);
const mockedCancelPayment = vi.mocked(paymentService.cancelPayment);

const makeTx = (overrides: Partial<IPaymentTransaction> = {}): IPaymentTransaction => ({
  id: 'tx-1',
  transactionCode: 'TXN-2026-01',
  provider: 'MOMO',
  purpose: 'PICKUP_ORDER',
  status: 'SUCCESS',
  amount: 150000,
  paidAt: '2026-12-20T10:05:00.000Z',
  expiresAt: '2026-12-20T10:20:00.000Z',
  createdAt: '2026-12-20T10:00:00.000Z',
  pickupOrderId: 'order-1',
  ...overrides,
});

const renderResult = (search: string) =>
  render(
    <MemoryRouter initialEntries={[`/payment/result${search}`]}>
      <Routes>
        <Route path="/payment/result" element={<PaymentResult />} />
        <Route path="/order/:orderId" element={<div>Chi tiết đơn</div>} />
        <Route path="/staff/reservations" element={<div>Quản lý đặt bàn</div>} />
      </Routes>
    </MemoryRouter>,
  );

describe('PaymentResult', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows failure state when gateway verification params are missing', async () => {
    renderResult('');

    expect(
      await screen.findByText('Không tìm thấy thông tin xác thực từ cổng thanh toán.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Thanh toán thất bại')).toBeInTheDocument();
  });

  it('displays success summary for verified MoMo pickup payment', async () => {
    mockedVerifyMomo.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: makeTx(),
    });

    renderResult('?orderId=TXN-2026-01&partnerCode=MOMO&resultCode=0');

    expect(await screen.findByText('Giao Dịch Đã Hoàn Tất!')).toBeInTheDocument();
    expect(screen.getByText('Ví MoMo')).toBeInTheDocument();
    expect(screen.getByText('TXN-2026-01')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Theo dõi đơn hàng/i })).toBeInTheDocument();
  });

  it('displays failed state when MoMo payment is not successful', async () => {
    mockedVerifyMomo.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: makeTx({ status: 'FAILED', paidAt: null }),
    });

    renderResult('?orderId=TXN-2026-01&partnerCode=MOMO&resultCode=1006');

    expect(await screen.findByText('Giao Dịch Chưa Thành Công')).toBeInTheDocument();
    expect(
      screen.getByText('Giao dịch chưa được thanh toán thành công hoặc đã bị hủy.'),
    ).toBeInTheDocument();
  });

  it('cancels SePay payment and shows release message when user cancels at gateway', async () => {
    mockedCancelPayment.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: makeTx({
        provider: 'SEPAY',
        purpose: 'RESERVATION_DEPOSIT',
        status: 'FAILED',
        pickupOrderId: null,
        reservationId: 'res-1',
      }),
    });

    renderResult('?provider=SEPAY&order_invoice_number=TXN-SEPAY-01&sepayStatus=cancel');

    await waitFor(() => {
      expect(mockedCancelPayment).toHaveBeenCalledWith('TXN-SEPAY-01');
    });
    expect(
      await screen.findByText('Bạn đã hủy thanh toán. Bàn đang giữ đã được giải phóng.'),
    ).toBeInTheDocument();
  });

  it('polls SePay verification up to 3 times and shows pending confirmation message when still pending', async () => {
    vi.useFakeTimers();
    mockedVerifySepay.mockResolvedValue({
      success: true,
      message: 'ok',
      data: makeTx({
        provider: 'SEPAY',
        transactionCode: 'TXN-SEPAY-PEND',
        status: 'PENDING',
        paidAt: null,
      }),
    });

    renderResult('?provider=SEPAY&order_invoice_number=TXN-SEPAY-PEND');

    await act(async () => {
      await Promise.resolve();
      await vi.advanceTimersByTimeAsync(1500);
      await vi.advanceTimersByTimeAsync(1500);
    });

    expect(mockedVerifySepay).toHaveBeenCalledTimes(3);
    expect(screen.getByText('Đang chờ xác nhận')).toBeInTheDocument();
    expect(screen.getByText('Đang Chờ Xác Nhận Thanh Toán')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Giao dịch đang chờ xác nhận từ ngân hàng. Vui lòng không thanh toán lại và kiểm tra sau ít phút.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('Thanh toán thất bại')).not.toBeInTheDocument();
    expect(screen.getByText('TXN-SEPAY-PEND')).toBeInTheDocument();
  });

  it('redirects staff back to reservation management after successful settlement payment', async () => {
    mockedVerifyMomo.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: makeTx({
        purpose: 'RESERVATION_SETTLEMENT',
        pickupOrderId: null,
        reservationId: 'res-settlement-1',
      }),
    });

    renderResult('?orderId=TXN-SET-01&partnerCode=MOMO&resultCode=0');

    expect(
      await screen.findByText('Hóa đơn đặt bàn đã được quyết toán trực tuyến thành công.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Xem thông tin đặt bàn')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Quay lại quản lý đặt bàn' }));
    expect(await screen.findByText('Quản lý đặt bàn')).toBeInTheDocument();
  });

  it('links staff back to reservation management when settlement payment fails', async () => {
    mockedVerifyMomo.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: makeTx({
        purpose: 'RESERVATION_SETTLEMENT',
        status: 'FAILED',
        paidAt: null,
        pickupOrderId: null,
        reservationId: 'res-settlement-2',
      }),
    });

    renderResult('?orderId=TXN-SET-02&partnerCode=MOMO&resultCode=1006');

    expect(await screen.findByText('Giao Dịch Chưa Thành Công')).toBeInTheDocument();
    const backLink = screen.getByRole('link', { name: 'Quay lại quản lý đặt bàn' });
    expect(backLink).toHaveAttribute('href', '/staff/reservations');
    expect(screen.queryByRole('link', { name: 'Quay lại đặt bàn' })).not.toBeInTheDocument();
  });
});
