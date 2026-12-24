import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import toast from 'react-hot-toast';
import { Reservation } from './Reservation';
import { branchService } from '../../services/admin/branchService';
import { branchMenuService } from '../../services/admin/branchMenuService';
import { tableService } from '../../services/admin/tableService';
import { reservationService } from '../../services/reservationService';
import { socketService } from '../../services/socketService';
import { useAuth } from '../../features/auth/AuthContext';
import type { IBranch } from '../../types/admin/branch.type';
import type { IBranchMenuItem } from '../../types/admin/branch-menu.type';
import type { ITable } from '../../types/admin/table.type';
import type { IAvailableSlotsResponse, IReservation } from '../../types/reservation.type';
import type { AuthUser } from '../../features/auth/types/auth.type';
import type { IAuthContext } from '../../types/auth.type';

type SocketHandler = (...args: unknown[]) => void;

const socketHandlers = vi.hoisted(() => new Map<string, Set<SocketHandler>>());

vi.mock('../../services/socketService', () => ({
  socketService: {
    connect: vi.fn(),
    joinBranch: vi.fn(),
    leaveBranch: vi.fn(),
    lockTable: vi.fn(),
    releaseTable: vi.fn(),
    on: vi.fn((event: string, cb: SocketHandler) => {
      let set = socketHandlers.get(event);
      if (!set) {
        set = new Set();
        socketHandlers.set(event, set);
      }
      set.add(cb);
    }),
    off: vi.fn((event: string, cb?: SocketHandler) => {
      if (cb) {
        socketHandlers.get(event)?.delete(cb);
      } else {
        socketHandlers.delete(event);
      }
    }),
  },
}));

vi.mock('../../services/admin/branchService', () => ({
  branchService: {
    getBranches: vi.fn(),
  },
}));

vi.mock('../../services/admin/branchMenuService', () => ({
  branchMenuService: {
    getPublicBranchMenu: vi.fn(),
  },
}));

vi.mock('../../services/admin/tableService', () => ({
  tableService: {
    searchAvailableTables: vi.fn(),
  },
}));

vi.mock('../../services/reservationService', () => ({
  reservationService: {
    getAvailableSlots: vi.fn(),
    createReservation: vi.fn(),
  },
}));

vi.mock('../../features/auth/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('react-hot-toast', () => {
  const toastFn = Object.assign(vi.fn(), {
    error: vi.fn(),
    success: vi.fn(),
    loading: vi.fn(),
  });
  return { default: toastFn };
});

const emitSocket = (event: string, payload: unknown) => {
  const handlers = socketHandlers.get(event);
  if (!handlers) return;
  for (const handler of handlers) {
    handler(payload);
  }
};

const mockedGetBranches = vi.mocked(branchService.getBranches);
const mockedGetSlots = vi.mocked(reservationService.getAvailableSlots);
const mockedSearchTables = vi.mocked(tableService.searchAvailableTables);
const mockedGetPublicBranchMenu = vi.mocked(branchMenuService.getPublicBranchMenu);
const mockedCreateReservation = vi.mocked(reservationService.createReservation);
const mockedUseAuth = vi.mocked(useAuth);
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
  slotDurationMinutes: 90,
  status: 'ACTIVE',
};

const sampleTable: ITable = {
  id: 'table-1',
  tableNumber: 'B01',
  floor: 1,
  status: 'AVAILABLE',
  branchId: 'branch-1',
  tableTypeId: 'type-4',
  tableType: { id: 'type-4', name: 'Bàn 4 người', capacity: 4, description: '' },
};

const sampleTableTwo: ITable = {
  id: 'table-2',
  tableNumber: 'B02',
  floor: 1,
  status: 'AVAILABLE',
  branchId: 'branch-1',
  tableTypeId: 'type-4',
  tableType: { id: 'type-4', name: 'Bàn 4 người', capacity: 4, description: '' },
};

const sampleMenuItem: IBranchMenuItem = {
  id: 'bm-1',
  branchId: 'branch-1',
  menuItemId: 'menu-1',
  isAvailable: true,
  isActive: true,
  priceOverride: 95000,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  menuItem: {
    id: 'menu-1',
    name: 'Lẩu Thái Hải Sản',
    description: 'Chua cay đặc trưng',
    price: 85000,
    isFeatured: true,
    isActive: true,
    categoryId: 'cat-1',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
};

const sampleUser: AuthUser = {
  id: 'user-1',
  email: 'khach@example.com',
  fullName: 'Trần Minh Khách',
  phone: '0912345678',
  role: 'CUSTOMER',
  provider: 'LOCAL',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const sampleSlotsResponse: IAvailableSlotsResponse = {
  branchId: 'branch-1',
  branchName: 'FoodHub Quận 1',
  date: '2026-12-20',
  slotDurationMinutes: 90,
  openTime: '08:00',
  closeTime: '22:00',
  slots: [
    { time: '11:30', isAvailable: false, remainingTables: 0 },
    { time: '18:00', isAvailable: true, remainingTables: 3 },
    { time: '19:30', isAvailable: true, remainingTables: 2 },
  ],
};

const createAuthContextValue = (overrides: Partial<IAuthContext>): IAuthContext => ({
  user: null,
  isAuthenticated: false,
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
  ...overrides,
});

const mockAuthenticatedUser = () => {
  mockedUseAuth.mockReturnValue(
    createAuthContextValue({
      user: sampleUser,
      isAuthenticated: true,
    }),
  );
};

const mockGuestUser = () => {
  mockedUseAuth.mockReturnValue(createAuthContextValue({}));
};

const renderReservation = () =>
  render(
    <MemoryRouter initialEntries={['/reservation?branchId=branch-1']}>
      <Reservation />
    </MemoryRouter>,
  );

const goToStep2 = async () => {
  const nextBtn = await screen.findByRole('button', { name: /Tiếp theo: Chọn bàn trên sơ đồ/i });
  await waitFor(() => expect(nextBtn).toBeEnabled());
  fireEvent.click(nextBtn);
  await screen.findByText('B01');
};

describe('Reservation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    socketHandlers.clear();
    Element.prototype.scrollIntoView = vi.fn();
    mockAuthenticatedUser();

    mockedGetBranches.mockResolvedValue({
      success: true,
      message: 'ok',
      data: [sampleBranch],
    });

    mockedGetSlots.mockResolvedValue({
      data: sampleSlotsResponse,
    } as Awaited<ReturnType<typeof reservationService.getAvailableSlots>>);

    mockedSearchTables.mockResolvedValue({
      data: [sampleTable, sampleTableTwo],
    } as Awaited<ReturnType<typeof tableService.searchAvailableTables>>);

    mockedGetPublicBranchMenu.mockResolvedValue({
      data: {
        branch: { id: 'branch-1', name: 'FoodHub Quận 1', address: '123 Lê Lợi, Q1' },
        items: [sampleMenuItem],
      },
    } as Awaited<ReturnType<typeof branchMenuService.getPublicBranchMenu>>);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('completes the 4-step booking flow with table hold and pre-order items', async () => {
    const created: IReservation = {
      id: 'res-1',
      reservationCode: 'FH-2026-001',
      branchId: 'branch-1',
      userId: 'user-1',
      customerName: 'Trần Minh Khách',
      customerPhone: '0912345678',
      guestCount: 2,
      reservationDate: '2026-12-20',
      reservationTime: '18:00',
      slotDurationMinutes: 90,
      status: 'PENDING',
      createdAt: '2026-12-20T09:00:00.000Z',
      updatedAt: '2026-12-20T09:00:00.000Z',
      branch: { id: 'branch-1', name: 'FoodHub Quận 1', phone: '0909123456' },
      table: { id: 'table-1', tableNumber: 'B01', floor: 1 },
      payments: [
        {
          id: 'pay-1',
          transactionCode: 'TXN-001',
          purpose: 'RESERVATION_DEPOSIT',
          reservationId: 'res-1',
          provider: 'SEPAY',
          amount: 50000,
          status: 'PENDING',
          expiresAt: '2026-12-20T09:15:00.000Z',
          createdAt: '2026-12-20T09:00:00.000Z',
        },
      ],
    };
    mockedCreateReservation.mockResolvedValue({
      data: created,
    } as Awaited<ReturnType<typeof reservationService.createReservation>>);

    const { unmount } = renderReservation();

    await waitFor(() => expect(screen.getByRole('button', { name: '18:00' })).toBeInTheDocument());
    expect(screen.getByRole('button', { name: '11:30' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Tăng số khách' }));
    const slot1930 = await screen.findByRole('button', { name: '19:30' });
    fireEvent.click(slot1930);

    await goToStep2();

    expect(socketService.connect).toHaveBeenCalledWith('user-1');
    expect(socketService.joinBranch).toHaveBeenCalledWith('branch-1');

    fireEvent.click(screen.getByText('B01'));
    expect(socketService.lockTable).toHaveBeenCalledWith(
      expect.objectContaining({
        branchId: 'branch-1',
        tableId: 'table-1',
        guestCount: 3,
      }),
    );

    const slotArg = vi.mocked(socketService.lockTable).mock.calls[0][0];
    act(() => {
      emitSocket('table:lock_success', {
        branchId: 'branch-1',
        tableId: 'table-1',
        tableNumber: 'B01',
        date: slotArg.date,
        time: slotArg.time,
        expiresAt: new Date(Date.now() + 600_000).toISOString(),
      });
    });

    expect(await screen.findByText(/Đang giữ 1\/5 bàn/)).toBeInTheDocument();
    expect(mockedToast.success).toHaveBeenCalledWith('Đã giữ bàn B01 trong 10 phút!');

    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục với 1 bàn/i }));

    const addDishBtn = await screen.findByRole('button', { name: 'Thêm Lẩu Thái Hải Sản' });
    fireEvent.click(addDishBtn);
    fireEvent.click(screen.getByRole('button', { name: 'Thêm một phần' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bớt một phần' }));

    expect(screen.getByRole('button', { name: /Tiếp tục \(1 món\)/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục \(1 món\)/i }));

    await screen.findByDisplayValue('Trần Minh Khách');
    fireEvent.change(screen.getByPlaceholderText(/Tổ chức sinh nhật/i), {
      target: { value: 'Bàn gần cửa sổ' },
    });

    expect(screen.queryByText('Tại nhà hàng')).not.toBeInTheDocument();
    expect(screen.getByAltText('MoMo')).toBeInTheDocument();
    expect(screen.getByAltText('SePay')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Thanh toán cọc 50\.000/i }));

    expect(await screen.findByText('FH-2026-001')).toBeInTheDocument();
    expect(screen.getByText(/Chờ thanh toán/)).toBeInTheDocument();
    expect(mockedCreateReservation).toHaveBeenCalledWith(
      expect.objectContaining({
        branchId: 'branch-1',
        tableId: 'table-1',
        tableIds: ['table-1'],
        customerName: 'Trần Minh Khách',
        customerPhone: '0912345678',
        specialNotes: 'Bàn gần cửa sổ',
        paymentProvider: 'MOMO',
        preOrders: [{ menuItemId: 'menu-1', quantity: 1, note: undefined }],
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Đặt bàn khác' }));
    expect(await screen.findByRole('button', { name: /Tiếp theo: Chọn bàn trên sơ đồ/i })).toBeInTheDocument();
    unmount();
    expect(socketService.releaseTable).not.toHaveBeenCalled();
  });

  it('handles table lock conflict from another user and refreshes table map', async () => {
    renderReservation();
    await goToStep2();

    fireEvent.click(screen.getByText('B01'));
    expect(await screen.findByText(/Đang giữ 1\/5 bàn/)).toBeInTheDocument();

    const initialCalls = mockedSearchTables.mock.calls.length;

    act(() => {
      emitSocket('table:lock_failed', {
        branchId: 'branch-1',
        tableId: 'table-1',
        reason: 'Bàn B01 vừa có khách giữ trước.',
      });
    });

    expect(mockedToast.error).toHaveBeenCalledWith('Bàn B01 vừa có khách giữ trước.');
    await waitFor(() => {
      expect(screen.queryByText(/Đang giữ 1\/5 bàn/)).not.toBeInTheDocument();
    });

    act(() => {
      emitSocket('table:locked', {
        branchId: 'branch-1',
        tableId: 'table-2',
        lockedBy: 'other-user',
        date: vi.mocked(socketService.lockTable).mock.calls[0][0].date,
        time: vi.mocked(socketService.lockTable).mock.calls[0][0].time,
        expiresAt: new Date(Date.now() + 300_000).toISOString(),
      });
    });

    expect(await screen.findByText('Đã có khách giữ chỗ')).toBeInTheDocument();

    act(() => {
      emitSocket('table:released', {
        branchId: 'branch-1',
        tableId: 'table-2',
        date: vi.mocked(socketService.lockTable).mock.calls[0][0].date,
        time: vi.mocked(socketService.lockTable).mock.calls[0][0].time,
      });
    });

    await waitFor(() => {
      expect(mockedSearchTables.mock.calls.length).toBeGreaterThan(initialCalls);
    });
  });

  it('releases a held table when leaving the reservation page', async () => {
    const { unmount } = renderReservation();
    await goToStep2();

    fireEvent.click(screen.getByText('B01'));
    expect(await screen.findByText(/Đang giữ 1\/5 bàn/)).toBeInTheDocument();

    unmount();

    expect(socketService.leaveBranch).toHaveBeenCalledWith('branch-1');
    expect(socketService.releaseTable).toHaveBeenCalledWith(
      expect.objectContaining({ branchId: 'branch-1', tableId: 'table-1' }),
    );
  });

  it('clears the selected table banner when hold countdown expires', async () => {
    renderReservation();
    await goToStep2();

    vi.useFakeTimers();
    fireEvent.click(screen.getByText('B01'));
    expect(screen.getByText(/Đang giữ 1\/5 bàn/)).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(600_000);
    });

    expect(mockedToast.error).toHaveBeenCalledWith(
      'Đã hết thời gian giữ bàn. Vui lòng chọn lại bàn.',
    );
    expect(screen.queryByText(/Đang giữ 1\/5 bàn/)).not.toBeInTheDocument();
  });

  it('redirects back to step 2 when submit fails because table is no longer held', async () => {
    mockedCreateReservation.mockRejectedValue({
      response: { data: { message: 'Bàn đã được đặt bởi khách khác, vui lòng chọn lại bàn.' } },
    });

    renderReservation();
    await goToStep2();
    fireEvent.click(screen.getByText('B01'));
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục với 1 bàn/i }));
    await screen.findByRole('button', { name: 'Bỏ qua bước này' });
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ qua bước này' }));
    await screen.findByDisplayValue('Trần Minh Khách');

    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận đặt bàn' }));

    await waitFor(() => {
      expect(mockedToast.error).toHaveBeenCalledWith(
        'Bàn đã được đặt bởi khách khác, vui lòng chọn lại bàn.',
      );
    });
    expect(await screen.findByText('Chọn vị trí bàn trên sơ đồ')).toBeInTheDocument();
  });

  it('warns unauthenticated users when clicking a table and displays slot error message', async () => {
    mockGuestUser();
    renderReservation();
    await goToStep2();

    fireEvent.click(screen.getByText('B01'));
    expect(mockedToast.error).toHaveBeenCalledWith(
      'Vui lòng đăng nhập để chọn và giữ bàn. Bạn vẫn có thể tiếp tục để nhà hàng tự xếp bàn.',
    );
    expect(socketService.lockTable).not.toHaveBeenCalled();

    mockedGetSlots.mockRejectedValueOnce({
      response: { status: 400, data: { message: 'Chi nhánh đóng cửa ngày này.' } },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Quay lại' }));
    const fourGuestsBtn = await screen.findByRole('button', { name: '4 người' });
    fireEvent.click(fourGuestsBtn);

    expect(await screen.findByText('Chi nhánh đóng cửa ngày này.')).toBeInTheDocument();
  });

  it('redirects to online deposit portal without releasing hold and allows clearing held tables', async () => {
    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, href: '' },
    });

    try {
      mockedCreateReservation.mockResolvedValueOnce({
        data: {
          id: 'res-pay-1',
          reservationCode: 'FH-PAY-01',
          payUrl: 'https://sandbox.momo.vn/pay/123',
        },
      } as Awaited<ReturnType<typeof reservationService.createReservation>>);

      const { unmount } = renderReservation();
      await goToStep2();

      fireEvent.click(screen.getByText('B01'));
      expect(await screen.findByText(/Đang giữ 1\/5 bàn/)).toBeInTheDocument();

      // Clicking a held table again releases only that table
      fireEvent.click(screen.getByText('B01'));
      expect(socketService.releaseTable).toHaveBeenCalledTimes(1);
      expect(screen.queryByText(/Đang giữ 1\/5 bàn/)).not.toBeInTheDocument();

      vi.mocked(socketService.releaseTable).mockClear();

      fireEvent.click(screen.getByText('B01'));
      expect(await screen.findByText(/Đang giữ 1\/5 bàn/)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Xóa hết' }));
      expect(socketService.releaseTable).toHaveBeenCalledTimes(1);
      expect(screen.queryByText(/Đang giữ 1\/5 bàn/)).not.toBeInTheDocument();

      vi.mocked(socketService.releaseTable).mockClear();

      fireEvent.click(screen.getByText('B02'));
      expect(await screen.findByText(/Đang giữ 1\/5 bàn/)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Tiếp tục với 1 bàn/i }));
      const searchInput = await screen.findByPlaceholderText('Tìm món ăn yêu thích...');
      fireEvent.change(searchInput, { target: { value: 'không tồn tại' } });
      expect(await screen.findByText('Không tìm thấy món phù hợp.')).toBeInTheDocument();
      fireEvent.change(searchInput, { target: { value: '' } });
      fireEvent.click(await screen.findByRole('button', { name: 'Thêm Lẩu Thái Hải Sản' }));
      fireEvent.click(screen.getByRole('button', { name: /Tiếp tục \(1 món\)/i }));

      await screen.findByDisplayValue('Trần Minh Khách');
      const phoneInput = screen.getByPlaceholderText('0912 345 678');
      fireEvent.change(phoneInput, { target: { value: '123' } });
      expect(screen.getByText('Số điện thoại không hợp lệ.')).toBeInTheDocument();

      fireEvent.change(phoneInput, { target: { value: '0912 345 678' } });
      fireEvent.click(screen.getByLabelText(/Ví MoMo/i));
      fireEvent.click(screen.getByRole('button', { name: /Thanh toán cọc/i }));

      await waitFor(() => {
        expect(window.location.href).toBe('https://sandbox.momo.vn/pay/123');
      });
      unmount();
      expect(socketService.releaseTable).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
    }
  });
});
