import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import toast from 'react-hot-toast';
import Checkout from './Checkout';
import { useCart, type CartContextValue } from '../../features/menu/CartContext';
import { useAuth } from '../../features/auth/AuthContext';
import { branchService } from '../../services/admin/branchService';
import { pickupOrderService } from '../../services/pickupOrderService';
import type { IAuthContext } from '../../types/auth.type';
import type { AuthUser } from '../../features/auth/types/auth.type';
import type { IBranch } from '../../types/admin/branch.type';
import type { IPickupOrder } from '../../types/pickup-order.type';

vi.mock('../../features/menu/CartContext', () => ({
  useCart: vi.fn(),
}));

vi.mock('../../features/auth/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../../services/admin/branchService', () => ({
  branchService: {
    getBranches: vi.fn(),
  },
}));

vi.mock('../../services/pickupOrderService', () => ({
  pickupOrderService: {
    createPickupOrder: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => {
  const toastFn = Object.assign(vi.fn(), {
    error: vi.fn(),
    success: vi.fn(),
  });
  return { default: toastFn };
});

const mockedUseCart = vi.mocked(useCart);
const mockedUseAuth = vi.mocked(useAuth);
const mockedGetBranches = vi.mocked(branchService.getBranches);
const mockedCreatePickupOrder = vi.mocked(pickupOrderService.createPickupOrder);
const mockedToast = vi.mocked(toast);

const sampleBranch: IBranch = {
  id: 'branch-1',
  name: 'FoodHub Quận 1',
  streetAddress: '123 Lê Lợi, Q1',
  provinceCode: '79',
  wardCode: '26734',
  phone: '0909123456',
  latitude: 10.77,
  longitude: 106.7,
  openingTime: '08:00',
  closingTime: '22:00',
  status: 'ACTIVE',
};

const sampleUser: AuthUser = {
  id: 'user-1',
  fullName: 'Trần Bảo',
  email: 'bao@example.com',
  phone: '0912345678',
  provider: 'LOCAL',
  role: 'CUSTOMER',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const makeCart = (overrides: Partial<CartContextValue> = {}): CartContextValue => ({
  items: [
    {
      id: 'item-1',
      name: 'Phở Bò Đặc Biệt',
      price: 85000,
      quantity: 2,
      selectedOption: 'Thêm thịt',
      selectedOptionPrice: 15000,
      branchId: 'branch-1',
    },
  ],
  deliveryType: 'pickup',
  coupon: null,
  branchId: 'branch-1',
  branchName: 'FoodHub Quận 1',
  totalItems: 2,
  subtotal: 200000,
  deliveryFee: 0,
  total: 200000,
  addItem: vi.fn(() => true),
  replaceCartWithItem: vi.fn(() => true),
  removeItem: vi.fn(),
  updateQuantity: vi.fn(),
  clearCart: vi.fn(),
  setDeliveryType: vi.fn(),
  ...overrides,
});

const mockAuth = (user: AuthUser | null) => {
  const ctx: IAuthContext = {
    user,
    isAuthenticated: Boolean(user),
    isLoading: false,
    isCheckingAuth: false,
    checkAuth: vi.fn(),
    updateUserProfile: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    requestRegisterOtp: vi.fn(),
    register: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    resendOtp: vi.fn(),
  };
  mockedUseAuth.mockReturnValue(ctx);
};

const renderCheckout = () =>
  render(
    <MemoryRouter initialEntries={['/checkout']}>
      <Routes>
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/cart" element={<div>Trang giỏ hàng</div>} />
        <Route path="/order/:orderId" element={<div>Trang theo dõi đơn</div>} />
      </Routes>
    </MemoryRouter>,
  );

describe('Checkout', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-20T10:00:00'));
    vi.clearAllMocks();
    mockAuth(sampleUser);
    mockedUseCart.mockReturnValue(makeCart());
    mockedGetBranches.mockResolvedValue({
      success: true,
      message: 'ok',
      data: [sampleBranch],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('redirects to cart when cart is empty', async () => {
    mockedUseCart.mockReturnValue(makeCart({ items: [], totalItems: 0, subtotal: 0, total: 0 }));
    const warnSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    renderCheckout();

    expect(await screen.findByText('Trang giỏ hàng')).toBeInTheDocument();
    warnSpy.mockRestore();
  });

  it('blocks submit when no pickup time slots remain for the day', async () => {
    vi.setSystemTime(new Date('2026-12-20T22:15:00'));

    renderCheckout();

    expect(
      await screen.findByText('Đã hết khung giờ phục vụ trong ngày đã chọn.'),
    ).toBeInTheDocument();
    const submitBtn = screen.getByRole('button', { name: /Đặt món/i });
    expect(submitBtn).toBeDisabled();
  });

  it('submits a COD pickup order, clears cart, and navigates to tracking view', async () => {
    const clearCart = vi.fn();
    mockedUseCart.mockReturnValue(makeCart({ clearCart }));
    const createdOrder: IPickupOrder = {
      id: 'order-1',
      orderCode: 'PK-2026-01',
      branchId: 'branch-1',
      customerName: 'Trần Bảo',
      customerPhone: '0912345678',
      pickupDate: '2026-12-20',
      pickupTime: '10:30',
      totalAmount: 200000,
      status: 'PENDING',
      createdAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-20T10:00:00.000Z',
    };
    mockedCreatePickupOrder.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: createdOrder,
    });

    renderCheckout();

    expect(await screen.findByText('10:30')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Đặt món/i })).toBeEnabled();
    });

    fireEvent.change(screen.getByPlaceholderText(/Đóng gói hộp riêng/i), {
      target: { value: 'Ít tương ớt' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Đặt món/i }));

    await waitFor(() => {
      expect(mockedCreatePickupOrder).toHaveBeenCalledWith(
        expect.objectContaining({
          branchId: 'branch-1',
          pickupDate: '2026-12-20',
          customerName: 'Trần Bảo',
          customerPhone: '0912345678',
          specialNotes: 'Ít tương ớt',
          items: [{ menuItemId: 'item-1', quantity: 2, note: 'Lựa chọn: Thêm thịt' }],
        }),
      );
    });

    expect(clearCart).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('PK-2026-01')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Theo dõi tiến trình chế biến/i }));
    expect(await screen.findByText('Trang theo dõi đơn')).toBeInTheDocument();
  });

  it('redirects to online payment gateway URL when MoMo returns payUrl', async () => {
    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, href: '' },
    });

    try {
      const clearCart = vi.fn();
      mockedUseCart.mockReturnValue(makeCart({ clearCart }));
      mockedCreatePickupOrder.mockResolvedValueOnce({
        success: true,
        message: 'ok',
        data: {
          id: 'order-2',
          orderCode: 'PK-MOMO-01',
          branchId: 'branch-1',
          customerName: 'Trần Bảo',
          customerPhone: '0912345678',
          pickupDate: '2026-12-20',
          pickupTime: '10:30',
          totalAmount: 200000,
          status: 'PENDING',
          payUrl: 'https://sandbox.momo.vn/checkout/order-2',
          createdAt: '2026-12-20T10:00:00.000Z',
          updatedAt: '2026-12-20T10:00:00.000Z',
        },
      });

      renderCheckout();

      expect(await screen.findByText('10:30')).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Đặt món/i })).toBeEnabled();
      });

      fireEvent.click(screen.getByLabelText(/Ví điện tử MoMo/i));
      fireEvent.click(screen.getByRole('button', { name: /Thanh toán qua MoMo/i }));

      await waitFor(() => {
        expect(window.location.href).toBe('https://sandbox.momo.vn/checkout/order-2');
      });
      expect(clearCart).toHaveBeenCalledTimes(1);
      expect(mockedToast.success).toHaveBeenCalledWith(
        'Đang chuyển hướng đến cổng thanh toán...',
      );
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
    }
  });

  it('locks pickup branch to the cart branch and links back to menu to switch branch', async () => {
    mockedGetBranches.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: [
        sampleBranch,
        {
          ...sampleBranch,
          id: 'branch-2',
          name: 'FoodHub Thủ Đức',
          streetAddress: '456 Võ Văn Ngân, Thủ Đức',
        },
      ],
    });

    renderCheckout();

    expect(await screen.findByText('Cố định theo giỏ hàng')).toBeInTheDocument();
    expect(screen.getByText('FoodHub Quận 1')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Chi nhánh ghé lấy món' })).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Quay lại Thực đơn để đổi chi nhánh/i }),
    ).toHaveAttribute('href', '/menu');
  });

  it('blocks submit when operatingHours marks the selected day as closed', async () => {
    // 2026-12-20 is Sunday (dayOfWeek = 0)
    mockedGetBranches.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: [
        {
          ...sampleBranch,
          operatingHours: [
            {
              dayOfWeek: 0,
              isOpen: false,
              openTime: '08:00',
              closeTime: '22:00',
            },
          ],
        },
      ],
    });

    renderCheckout();

    expect(
      await screen.findByText(
        'Chi nhánh không mở cửa phục vụ vào ngày đã chọn. Vui lòng chọn ngày khác.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Đặt món/i })).toBeDisabled();
  });

  it('rejects invalid Vietnamese phone number before submitting order', async () => {
    renderCheckout();

    expect(await screen.findByText('10:30')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Đặt món/i })).toBeEnabled();
    });

    fireEvent.change(screen.getByPlaceholderText('0912345678'), {
      target: { value: '12345' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Đặt món/i }));

    expect(mockedToast.error).toHaveBeenCalledWith(
      'Số điện thoại không hợp lệ (ví dụ: 0912345678)',
    );
    expect(mockedCreatePickupOrder).not.toHaveBeenCalled();
  });
});
