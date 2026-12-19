import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import toast from 'react-hot-toast';
import { TableOrderPage } from './TableOrderPage';
import { dineInService } from '../../services/dineInService';
import { socketService } from '../../services/socketService';
import { useTheme } from '../../hooks/ThemeContext';
import type { IDineInMenuItem, IInvoice, ITableSessionResponse } from '../../types/dine-in.type';

type SocketHandler = (...args: unknown[]) => void;

const socketHandlers = vi.hoisted(() => new Map<string, Set<SocketHandler>>());
const mockSocket = vi.hoisted(() => ({ connected: true }));

vi.mock('../../services/socketService', () => ({
  socketService: {
    connect: vi.fn(() => mockSocket),
    joinTable: vi.fn(),
    leaveTable: vi.fn(),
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

vi.mock('../../services/dineInService', () => ({
  dineInService: {
    getTableSession: vi.fn(),
    createOrderBatch: vi.fn(),
    requestPayment: vi.fn(),
  },
}));

vi.mock('../../hooks/ThemeContext', () => ({
  useTheme: vi.fn(),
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

const mockedGetSession = vi.mocked(dineInService.getTableSession);
const mockedCreateBatch = vi.mocked(dineInService.createOrderBatch);
const mockedRequestPayment = vi.mocked(dineInService.requestPayment);
const mockedUseTheme = vi.mocked(useTheme);
const mockedToast = vi.mocked(toast);

const menuItems: IDineInMenuItem[] = [
  {
    id: 'dish-1',
    name: 'Bún Bò Huế',
    description: 'Đậm vị cay nồng',
    price: 75000,
    originalPrice: 90000,
    isFeatured: true,
    preparationTime: 10,
    category: { id: 'cat-1', name: 'Món nước' },
  },
  {
    id: 'dish-2',
    name: 'Trà Đào Cam Sả',
    description: 'Thanh mát',
    price: 35000,
    category: { id: 'cat-2', name: 'Đồ uống' },
  },
];

const openInvoice: IInvoice = {
  id: 'inv-1',
  invoiceCode: 'HD-100',
  branchId: 'branch-1',
  tableId: 'table-1',
  customerName: 'Nguyễn Minh',
  guestCount: 2,
  subtotal: 75000,
  discountAmount: 0,
  finalAmount: 75000,
  status: 'OPEN',
  openedAt: '2026-12-20T10:00:00.000Z',
  createdAt: '2026-12-20T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
  batches: [
    {
      id: 'batch-1',
      batchNumber: 1,
      invoiceId: 'inv-1',
      branchId: 'branch-1',
      tableId: 'table-1',
      orderedByRole: 'USER',
      note: 'Ra nhanh giúp bàn',
      createdAt: '2026-12-20T10:05:00.000Z',
      updatedAt: '2026-12-20T10:05:00.000Z',
      items: [
        {
          id: 'oi-1',
          batchId: 'batch-1',
          menuItemId: 'dish-1',
          quantity: 1,
          unitPrice: 75000,
          subtotal: 75000,
          note: 'Ít cay',
          status: 'READY',
          createdAt: '2026-12-20T10:05:00.000Z',
          updatedAt: '2026-12-20T10:10:00.000Z',
          menuItem: { id: 'dish-1', name: 'Bún Bò Huế' },
        },
      ],
    },
  ],
};

const sessionData = (invoice: IInvoice | null): ITableSessionResponse => ({
  table: {
    id: 'table-1',
    tableNumber: 'B01',
    floor: 1,
    status: invoice ? 'OCCUPIED' : 'AVAILABLE',
    capacity: 4,
    branch: { id: 'branch-1', name: 'FoodHub Quận 1', status: 'ACTIVE' },
  },
  activeInvoice: invoice,
  menu: menuItems,
});

const renderPage = (tableId = 'table-1') =>
  render(
    <MemoryRouter initialEntries={[`/table-order/${tableId}`]}>
      <Routes>
        <Route path="/table-order/:tableId" element={<TableOrderPage />} />
        <Route path="/" element={<div>Trang chủ</div>} />
      </Routes>
    </MemoryRouter>,
  );

describe('TableOrderPage', () => {
  beforeEach(() => {
    socketHandlers.clear();
    mockSocket.connected = true;
    vi.clearAllMocks();
    mockedUseTheme.mockReturnValue({ isDark: false, toggleTheme: vi.fn() });
  });

  it('shows error state when table code or token is invalid', async () => {
    mockedGetSession.mockRejectedValueOnce({
      response: { data: { message: 'Mã QR bàn không hợp lệ' } },
    });

    renderPage('invalid-token');

    expect(await screen.findByText('Không tìm thấy thông tin bàn')).toBeInTheDocument();
    expect(screen.getByText('Mã QR bàn không hợp lệ')).toBeInTheDocument();

    mockedGetSession.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: sessionData(null),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Bún Bò Huế')).toBeInTheDocument();
  });

  it('submits an order batch from menu tab and switches to invoice tab', async () => {
    mockedGetSession.mockResolvedValue({
      success: true,
      message: 'ok',
      data: sessionData(null),
    });
    mockedCreateBatch.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: {
        batch: openInvoice.batches![0],
        updatedInvoice: openInvoice,
      },
    });

    renderPage();

    expect(await screen.findByText('Bún Bò Huế')).toBeInTheDocument();
    expect(screen.getByText('Realtime')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Đồ uống' }));
    expect(screen.queryByText('Bún Bò Huế')).not.toBeInTheDocument();
    expect(screen.getByText('Trà Đào Cam Sả')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Tất cả/i }));

    const addButtons = screen.getAllByRole('button', { name: 'Thêm' });
    fireEvent.click(addButtons[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Tăng số lượng Bún Bò Huế' }));
    fireEvent.click(screen.getByRole('button', { name: 'Giảm số lượng Bún Bò Huế' }));

    fireEvent.click(screen.getByRole('button', { name: /Xem & Gửi Bếp/i }));

    fireEvent.change(screen.getByPlaceholderText(/Tên khách hàng/i), {
      target: { value: 'Nguyễn Minh' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Ghi chú riêng cho món này/i), {
      target: { value: 'Ít cay' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Lên món khai vị trước/i), {
      target: { value: 'Ra nhanh giúp bàn' },
    });

    mockedGetSession.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: sessionData(openInvoice),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Gửi Xuống Bếp' }));

    await waitFor(() => {
      expect(mockedCreateBatch).toHaveBeenCalledWith('table-1', {
        items: [{ menuItemId: 'dish-1', quantity: 1, note: 'Ít cay' }],
        note: 'Ra nhanh giúp bàn',
        customerName: 'Nguyễn Minh',
        customerPhone: undefined,
      });
    });

    expect(mockedToast.success).toHaveBeenCalledWith(
      'Đã gửi đợt #1 (1 món) xuống nhà bếp!',
    );
    expect(await screen.findByText('Chi tiết các đợt gọi món (1)')).toBeInTheDocument();
    expect(screen.getAllByText('HD-100').length).toBeGreaterThanOrEqual(1);
  });

  it('displays error toast when submitting an order with a sold-out item', async () => {
    mockedGetSession.mockResolvedValue({
      success: true,
      message: 'ok',
      data: sessionData(openInvoice),
    });
    mockedCreateBatch.mockRejectedValueOnce({
      response: { data: { message: 'Món "Bún Bò Huế" hiện đã tạm hết.' } },
    });

    renderPage();
    await screen.findByText('Bún Bò Huế');

    fireEvent.click(screen.getAllByRole('button', { name: 'Thêm' })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Xem & Gửi Bếp/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Gửi Xuống Bếp' }));

    await waitFor(() => {
      expect(mockedToast.error).toHaveBeenCalledWith('Món "Bún Bò Huế" hiện đã tạm hết.');
    });
  });

  it('requests bill checkout from invoice tab and handles realtime invoice close', async () => {
    const pendingInvoice: IInvoice = { ...openInvoice, status: 'PAYMENT_PENDING' };
    mockedGetSession.mockResolvedValue({
      success: true,
      message: 'ok',
      data: sessionData(openInvoice),
    });
    mockedRequestPayment.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: pendingInvoice,
    });

    const { unmount } = renderPage();
    await screen.findByText('Bún Bò Huế');

    fireEvent.click(screen.getByRole('button', { name: /Đơn & Hóa đơn/i }));
    expect(await screen.findByText('Chi tiết các đợt gọi món (1)')).toBeInTheDocument();
    expect(screen.getAllByText('HD-100').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: 'Yêu Cầu Thanh Toán' }));
    expect(await screen.findByText('Yêu cầu thanh toán tại bàn?')).toBeInTheDocument();

    mockedGetSession.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: sessionData(pendingInvoice),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu thanh toán' }));

    await waitFor(() => {
      expect(mockedRequestPayment).toHaveBeenCalledWith('table-1');
    });
    expect(await screen.findByText(/Chờ nhân viên thu tiền/i)).toBeInTheDocument();

    mockedGetSession.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: sessionData(null),
    });

    act(() => {
      emitSocket('table:item_status_changed', { menuItemName: 'Bún Bò Huế', status: 'READY' });
      emitSocket('table:invoice_closed');
    });

    expect(mockedToast.success).toHaveBeenCalledWith(
      'Món "Bún Bò Huế" đã làm xong và chuẩn bị mang ra bàn!',
      { duration: 4500 },
    );
    expect(mockedToast.success).toHaveBeenCalledWith(
      'Hóa đơn bàn đã được thanh toán hoàn tất. Cảm ơn quý khách!',
    );

    unmount();
    expect(socketService.leaveTable).toHaveBeenCalledWith('table-1');
    expect(socketService.leaveBranch).toHaveBeenCalledWith('branch-1');
  });
});
