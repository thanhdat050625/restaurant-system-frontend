import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import toast from 'react-hot-toast';
import { KitchenDashboard } from './KitchenDashboard';
import { KitchenFilterProvider } from '../../features/kitchen/KitchenFilterContext';
import { useAuth } from '../../features/auth/AuthContext';
import { useNotifications } from '../../features/notifications/NotificationContext';
import { useTheme } from '../../hooks/ThemeContext';
import { useSocketConnectionStatus } from '../../hooks/useSocketConnectionStatus';
import { kitchenService } from '../../services/kitchenService';
import { branchService } from '../../services/admin/branchService';
import { socketService } from '../../services/socketService';
import type { IAuthContext } from '../../types/auth.type';
import type { AuthUser } from '../../features/auth/types/auth.type';
import type { IKitchenDineInBatch, IKitchenPickupOrder, IKitchenQueueResponse } from '../../types/kitchen.type';

type SocketHandler = (...args: unknown[]) => void;

const socketHandlers = vi.hoisted(() => new Map<string, Set<SocketHandler>>());

vi.mock('../../services/socketService', () => ({
  socketService: {
    connect: vi.fn(),
    joinKitchen: vi.fn(),
    leaveKitchen: vi.fn(),
    joinBranch: vi.fn(),
    leaveBranch: vi.fn(),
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

vi.mock('../../services/kitchenService', () => ({
  kitchenService: {
    getKitchenQueue: vi.fn(),
    updateOrderItemStatus: vi.fn(),
    updateOrderBatchStatus: vi.fn(),
    updatePickupOrderStatus: vi.fn(),
  },
}));

vi.mock('../../services/admin/branchService', () => ({
  branchService: {
    getBranches: vi.fn(),
  },
}));

vi.mock('../../features/auth/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../../features/notifications/NotificationContext', () => ({
  useNotifications: vi.fn(),
}));

vi.mock('../../hooks/ThemeContext', () => ({
  useTheme: vi.fn(),
}));

vi.mock('../../hooks/useSocketConnectionStatus', () => ({
  useSocketConnectionStatus: vi.fn(),
}));

vi.mock('react-hot-toast', () => {
  const toastFn = Object.assign(vi.fn(), {
    error: vi.fn(),
    success: vi.fn(),
  });
  return { default: toastFn };
});

const emitSocket = (event: string, payload?: unknown) => {
  const handlers = socketHandlers.get(event);
  if (!handlers) return;
  for (const handler of handlers) {
    handler(payload);
  }
};

const mockedGetKitchenQueue = vi.mocked(kitchenService.getKitchenQueue);
const mockedUpdateItemStatus = vi.mocked(kitchenService.updateOrderItemStatus);
const mockedUpdateBatchStatus = vi.mocked(kitchenService.updateOrderBatchStatus);
const mockedUpdatePickupStatus = vi.mocked(kitchenService.updatePickupOrderStatus);
const mockedGetBranches = vi.mocked(branchService.getBranches);
const mockedUseAuth = vi.mocked(useAuth);
const mockedUseNotifications = vi.mocked(useNotifications);
const mockedUseTheme = vi.mocked(useTheme);
const mockedUseSocketStatus = vi.mocked(useSocketConnectionStatus);
const mockedToast = vi.mocked(toast);

const chefUser: AuthUser = {
  id: 'chef-1',
  fullName: 'Đầu Bếp An',
  email: 'bep@example.com',
  provider: 'LOCAL',
  role: 'KITCHEN',
  isActive: true,
  branchId: 'branch-1',
  branch: { id: 'branch-1', name: 'FoodHub Quận 1' },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const adminUser: AuthUser = {
  ...chefUser,
  id: 'admin-1',
  fullName: 'Quản Lý Bình',
  role: 'ADMIN',
  branchId: null,
  branch: null,
};

const sampleBatch: IKitchenDineInBatch = {
  id: 'batch-1',
  batchNumber: 2,
  invoiceId: 'inv-1',
  branchId: 'branch-1',
  tableId: 'table-1',
  orderedByRole: 'USER',
  note: 'Ưu tiên ra nhanh',
  createdAt: new Date(Date.now() - 20 * 60_000).toISOString(),
  updatedAt: new Date().toISOString(),
  table: { id: 'table-1', tableNumber: 'B05', floor: 2 },
  invoice: { id: 'inv-1', invoiceCode: 'INV-001', customerName: 'Nguyễn An' },
  items: [
    {
      id: 'item-queued',
      batchId: 'batch-1',
      menuItemId: 'm-1',
      quantity: 2,
      unitPrice: 85000,
      subtotal: 170000,
      note: 'Ít cay',
      status: 'QUEUED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      menuItem: { id: 'm-1', name: 'Phở Bò Wagyu' },
    },
    {
      id: 'item-prep',
      batchId: 'batch-1',
      menuItemId: 'm-2',
      quantity: 1,
      unitPrice: 55000,
      subtotal: 55000,
      status: 'PREPARING',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      menuItem: { id: 'm-2', name: 'Gỏi Cuốn Tôm Thịt' },
    },
  ],
};

const samplePickupOrder: IKitchenPickupOrder = {
  id: 'pickup-1',
  orderCode: 'PK-100',
  branchId: 'branch-1',
  customerName: 'Lê Chi',
  customerPhone: '0909888777',
  pickupDate: '2026-12-20',
  pickupTime: '18:30',
  totalAmount: 120000,
  specialNotes: 'Lấy thêm đũa',
  status: 'CONFIRMED',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  items: [
    {
      id: 'pi-1',
      orderId: 'pickup-1',
      menuItemId: 'm-3',
      quantity: 1,
      unitPrice: 120000,
      subtotal: 120000,
      note: 'Không hành',
      menuItem: { id: 'm-3', name: 'Cơm Tấm Sườn Bì' },
    },
  ],
};

const queueResponse = (overrides: Partial<IKitchenQueueResponse> = {}): {
  success: boolean;
  message: string;
  data: IKitchenQueueResponse;
} => ({
  success: true,
  message: 'ok',
  data: {
    branchId: 'branch-1',
    summary: { queuedCount: 2, preparingCount: 1, readyCount: 0, totalActive: 3 },
    dineInBatches: [sampleBatch],
    pickupOrders: [samplePickupOrder],
    ...overrides,
  },
});

const mockAuth = (user: AuthUser) => {
  const ctx: IAuthContext = {
    user,
    isAuthenticated: true,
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

const renderKitchen = (initialEntry = '/kitchen') =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <KitchenFilterProvider>
        <KitchenDashboard />
      </KitchenFilterProvider>
    </MemoryRouter>,
  );

describe('KitchenDashboard', () => {
  beforeEach(() => {
    sessionStorage.clear();
    socketHandlers.clear();
    vi.clearAllMocks();
    mockAuth(chefUser);
    mockedUseSocketStatus.mockReturnValue('connected');
    mockedUseTheme.mockReturnValue({
      isDark: false,
      toggleTheme: vi.fn(),
    });
    mockedUseNotifications.mockReturnValue({
      notifications: [],
      unreadCount: 0,
      isLoading: false,
      error: null,
      soundEnabled: false,
      preferences: {
        inApp: {
          reservation: true,
          pickup: true,
          kitchen: true,
          payment: true,
          security: true,
          account: true,
        },
        email: {
          reservation: true,
          pickup: true,
        },
        soundEnabled: false,
      },
      isSavingPreferences: false,
      toggleSound: vi.fn(),
      updatePreferences: vi.fn(),
      refreshNotifications: vi.fn(),
      markAsRead: vi.fn(),
      markAllAsRead: vi.fn(),
      openNotificationTarget: vi.fn(),
    });
    mockedGetKitchenQueue.mockResolvedValue(queueResponse());
    mockedUpdateItemStatus.mockResolvedValue({ success: true, message: 'ok', data: sampleBatch.items[0] });
    mockedUpdateBatchStatus.mockResolvedValue({
      success: true,
      message: 'ok',
      data: {
        id: 'batch-1',
        batchNumber: 2,
        invoiceId: 'inv-1',
        branchId: 'branch-1',
        tableId: 'table-1',
        orderedByRole: 'USER',
        createdAt: sampleBatch.createdAt,
        updatedAt: sampleBatch.updatedAt,
        items: sampleBatch.items,
      },
    });
    mockedUpdatePickupStatus.mockResolvedValue({ success: true, message: 'ok', data: samplePickupOrder });
  });

  it('shows the empty queue state when no dine-in batches or pickup orders exist', async () => {
    mockedGetKitchenQueue.mockResolvedValueOnce(
      queueResponse({
        summary: { queuedCount: 0, preparingCount: 0, readyCount: 0, totalActive: 0 },
        dineInBatches: [],
        pickupOrders: [],
      }),
    );

    renderKitchen();

    expect(await screen.findByText('Nhà bếp hiện đang trống đơn!')).toBeInTheDocument();
    expect(screen.getByText('Realtime Live')).toBeInTheDocument();
    expect(socketService.joinKitchen).toHaveBeenCalledWith('branch-1');
    expect(socketService.joinBranch).toHaveBeenCalledWith('branch-1');
  });

  it('advances dine-in item, batch, and pickup order statuses and cancels an item with reason', async () => {
    renderKitchen();

    expect(await screen.findByText('Phở Bò Wagyu')).toBeInTheDocument();
    expect(screen.getByText('#PK-100')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Nấu' }));
    await waitFor(() => {
      expect(mockedUpdateItemStatus).toHaveBeenCalledWith('item-queued', { status: 'PREPARING' });
    });

    fireEvent.click(screen.getByRole('button', { name: 'Xong món' }));
    await waitFor(() => {
      expect(mockedUpdateItemStatus).toHaveBeenCalledWith('item-prep', { status: 'READY' });
    });

    fireEvent.click(screen.getByRole('button', { name: 'Nhận làm cả đợt' }));
    await waitFor(() => {
      expect(mockedUpdateBatchStatus).toHaveBeenCalledWith('batch-1', { status: 'PREPARING' });
    });

    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu làm món' }));
    await waitFor(() => {
      expect(mockedUpdatePickupStatus).toHaveBeenCalledWith('pickup-1', 'PREPARING');
    });

    const cancelButtons = screen.getAllByRole('button', { name: 'Hết/Hủy' });
    fireEvent.click(cancelButtons[0]);
    expect(await screen.findByText('Báo hết / Hủy món')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ngưng phục vụ món này hôm nay' }));
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận hủy món' }));

    await waitFor(() => {
      expect(mockedUpdateItemStatus).toHaveBeenCalledWith('item-queued', {
        status: 'CANCELLED',
        cancelledReason: 'Ngưng phục vụ món này hôm nay',
      });
    });
  });

  it('shows API error state on queue fetch failure, retries, and displays toast on update failure', async () => {
    mockedGetKitchenQueue.mockRejectedValueOnce({
      response: { data: { message: 'Lỗi máy chủ bếp' } },
    });

    renderKitchen();

    expect(await screen.findByText('Lỗi máy chủ bếp')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Phở Bò Wagyu')).toBeInTheDocument();

    mockedUpdateItemStatus.mockRejectedValueOnce({
      response: { data: { message: ['Không thể chuyển trạng thái'] } },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Nấu' }));
    await waitFor(() => {
      expect(mockedToast.error).toHaveBeenCalledWith('Không thể chuyển trạng thái');
    });
  });

  it('shows realtime disconnection status and banner and handles socket events for admin', async () => {
    mockAuth(adminUser);
    mockedUseSocketStatus.mockReturnValue('disconnected');
    mockedGetBranches.mockResolvedValue({
      success: true,
      message: 'ok',
      data: [
        {
          id: 'branch-1',
          name: 'FoodHub Quận 1',
          streetAddress: '123 Lê Lợi',
          provinceCode: '79',
          wardCode: '26734',
          phone: '0909123456',
          latitude: 10.77,
          longitude: 106.7,
          status: 'ACTIVE',
        },
        {
          id: 'branch-2',
          name: 'FoodHub Thủ Đức',
          streetAddress: '1 Võ Văn Ngân',
          provinceCode: '79',
          wardCode: '26800',
          phone: '0909000111',
          latitude: 10.85,
          longitude: 106.77,
          status: 'ACTIVE',
        },
      ],
    });

    const { unmount } = renderKitchen('/kitchen?branchId=branch-2');

    expect(await screen.findByText('Mất kết nối realtime')).toBeInTheDocument();
    expect(
      screen.getByText(/Mất kết nối thời gian thực với máy chủ/i),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(mockedGetKitchenQueue).toHaveBeenCalledWith(
        expect.objectContaining({ branchId: 'branch-2' }),
      );
    });

    const callsBeforeSocket = mockedGetKitchenQueue.mock.calls.length;
    act(() => {
      emitSocket('kitchen:new_batch', { tableNumber: 'B09', batchNumber: 3 });
      emitSocket('pickupOrder:created', { orderCode: 'PK-999' });
    });

    expect(mockedToast.success).toHaveBeenCalledWith('Đơn mới tại B09 (Đợt #3)!', {
      duration: 4500,
    });
    expect(mockedToast.success).toHaveBeenCalledWith('Có đơn mang về mới #PK-999!', {
      duration: 4500,
    });
    await waitFor(() => {
      expect(mockedGetKitchenQueue.mock.calls.length).toBeGreaterThan(callsBeforeSocket);
    });

    const callsBeforeClose = mockedGetKitchenQueue.mock.calls.length;
    act(() => {
      emitSocket('table:invoice_closed', { invoiceId: 'inv-1', invoiceCode: 'INV-001' });
    });
    await waitFor(() => {
      expect(mockedGetKitchenQueue.mock.calls.length).toBeGreaterThan(callsBeforeClose);
    });

    unmount();
    expect(socketService.leaveKitchen).toHaveBeenCalled();
    expect(socketService.leaveBranch).toHaveBeenCalled();
  });

  it('filters queue by source and status', async () => {
    renderKitchen();
    await screen.findByText('Phở Bò Wagyu');

    fireEvent.click(screen.getByRole('button', { name: /Mang về/i }));
    await waitFor(() => {
      expect(mockedGetKitchenQueue).toHaveBeenCalledWith(
        expect.objectContaining({ source: 'PICKUP' }),
      );
    });

    fireEvent.click(screen.getByRole('button', { name: 'Đang nấu' }));
    await waitFor(() => {
      expect(mockedGetKitchenQueue).toHaveBeenCalledWith(
        expect.objectContaining({ source: 'PICKUP', status: 'PREPARING' }),
      );
    });
  });
});
