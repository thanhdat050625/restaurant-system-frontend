import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReservationSettlementModal } from './ReservationSettlementModal';
import { reservationService } from '../../../services/reservationService';
import { kitchenService } from '../../../services/kitchenService';
import type { IReservation, IReservationBill } from '../../../types/reservation.type';

vi.mock('../../../services/reservationService', () => ({
  reservationService: {
    getBill: vi.fn(),
    settleBill: vi.fn(),
  },
}));

vi.mock('../../../services/kitchenService', () => ({
  kitchenService: {
    updateOrderItemStatus: vi.fn(),
  },
}));

vi.mock('../../../services/socketService', () => ({
  socketService: {
    on: vi.fn(),
    off: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
  }),
}));

const mockedGetBill = vi.mocked(reservationService.getBill);
const mockedSettleBill = vi.mocked(reservationService.settleBill);
const mockedUpdateKitchenItem = vi.mocked(kitchenService.updateOrderItemStatus);

const sampleReservation: IReservation = {
  id: 'res-1',
  reservationCode: 'RES-20261223-TEST',
  branchId: 'branch-1',
  customerName: 'Nguyễn Văn A',
  customerPhone: '0901234567',
  guestCount: 4,
  reservationDate: '2026-12-23T00:00:00.000Z',
  reservationTime: '19:00',
  slotDurationMinutes: 90,
  status: 'SEATED',
  createdAt: '2026-12-23T10:00:00.000Z',
  updatedAt: '2026-12-23T12:00:00.000Z',
};

const makeBill = (overrides: Partial<IReservationBill> = {}): IReservationBill => ({
  reservationId: 'res-1',
  reservationCode: 'RES-20261223-TEST',
  status: 'SEATED',
  reservationDate: '2026-12-23T00:00:00.000Z',
  reservationTime: '19:00',
  slotDurationMinutes: 90,
  customerName: 'Nguyễn Văn A',
  customerPhone: '0901234567',
  table: { id: 't1', tableNumber: 'B101', floor: 1 },
  items: [
    {
      id: 'item-served',
      menuItemId: 'm1',
      name: 'Lẩu Hải Sản',
      quantity: 1,
      unitPrice: 250000,
      subtotal: 250000,
      status: 'SERVED',
    },
  ],
  unservedSummary: {
    queuedCount: 0,
    preparingCount: 0,
    readyCount: 0,
    totalUnserved: 0,
  },
  totalFoodAmount: 250000,
  depositAmount: 50000,
  settlementAmount: 0,
  remainingAmount: 200000,
  isSettled: false,
  payments: [],
  ...overrides,
});

describe('ReservationSettlementModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows warning, blocks submit until confirmed, and allows cancelling QUEUED items before settling', async () => {
    const billWithQueued = makeBill({
      items: [
        {
          id: 'item-served',
          menuItemId: 'm1',
          name: 'Lẩu Hải Sản',
          quantity: 1,
          unitPrice: 250000,
          subtotal: 250000,
          status: 'SERVED',
        },
        {
          id: 'item-queued',
          menuItemId: 'm2',
          name: 'Gỏi Cuốn Tôm Thịt',
          quantity: 1,
          unitPrice: 80000,
          subtotal: 80000,
          status: 'QUEUED',
        },
      ],
      unservedSummary: {
        queuedCount: 1,
        preparingCount: 0,
        readyCount: 0,
        totalUnserved: 1,
      },
      totalFoodAmount: 330000,
      remainingAmount: 280000,
    });
    const billAfterCancel = makeBill();

    mockedGetBill
      .mockResolvedValueOnce({ success: true, message: 'ok', data: billWithQueued })
      .mockResolvedValueOnce({ success: true, message: 'ok', data: billAfterCancel });
    mockedUpdateKitchenItem.mockResolvedValueOnce({ success: true, message: 'ok', data: {} as never });

    render(
      <ReservationSettlementModal
        isOpen
        onClose={vi.fn()}
        reservation={sampleReservation}
      />,
    );

    expect(await screen.findByText(/Còn 1 món chưa đánh dấu "Đã phục vụ"/i)).toBeInTheDocument();
    const submitBtn = screen.getByRole('button', { name: /Xác nhận thu/i });
    expect(submitBtn).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Hủy món' }));

    await waitFor(() => {
      expect(mockedUpdateKitchenItem).toHaveBeenCalledWith('item-queued', {
        status: 'CANCELLED',
        cancelledReason: 'Hủy món chưa làm trước khi quyết toán',
      });
    });

    await waitFor(() => {
      expect(screen.queryByText(/món chưa đánh dấu "Đã phục vụ"/i)).not.toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Xác nhận thu/i })).toBeEnabled();
  });

  it('sends confirmUnservedItems=true when staff explicitly confirms unserved items', async () => {
    const billWithPreparing = makeBill({
      items: [
        {
          id: 'item-prep',
          menuItemId: 'm1',
          name: 'Lẩu Hải Sản',
          quantity: 1,
          unitPrice: 250000,
          subtotal: 250000,
          status: 'PREPARING',
        },
      ],
      unservedSummary: {
        queuedCount: 0,
        preparingCount: 1,
        readyCount: 0,
        totalUnserved: 1,
      },
    });
    const settledBill = makeBill({ status: 'COMPLETED', remainingAmount: 0, isSettled: true });

    mockedGetBill
      .mockResolvedValueOnce({ success: true, message: 'ok', data: billWithPreparing })
      .mockResolvedValueOnce({ success: true, message: 'ok', data: settledBill });
    mockedSettleBill.mockResolvedValueOnce({ success: true, message: 'ok', data: settledBill });

    render(
      <ReservationSettlementModal
        isOpen
        onClose={vi.fn()}
        reservation={sampleReservation}
      />,
    );

    expect(await screen.findByText('Đang nấu')).toBeInTheDocument();
    const submitBtn = screen.getByRole('button', { name: /Xác nhận thu/i });
    expect(submitBtn).toBeDisabled();

    fireEvent.click(screen.getByRole('checkbox'));
    expect(submitBtn).toBeEnabled();

    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(mockedSettleBill).toHaveBeenCalledWith('res-1', {
        paymentMethod: 'CASH',
        note: undefined,
        confirmUnservedItems: true,
      });
    });
  });
});
