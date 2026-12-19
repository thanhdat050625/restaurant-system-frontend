import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import toast from 'react-hot-toast';
import { useTableHold } from './useTableHold';
import { socketService } from '../../services/socketService';
import type { ITable } from '../../types/admin/table.type';

vi.mock('../../services/socketService', () => ({
  socketService: {
    releaseTable: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => {
  const toastFn = Object.assign(vi.fn(), {
    error: vi.fn(),
    success: vi.fn(),
  });
  return { default: toastFn };
});

const mockedReleaseTable = vi.mocked(socketService.releaseTable);
const mockedToast = vi.mocked(toast);

const makeTable = (id: string, tableNumber: string): ITable => ({
  id,
  tableNumber,
  floor: 1,
  status: 'AVAILABLE',
  branchId: 'branch-1',
  tableTypeId: 'type-1',
  tableType: { id: 'type-1', name: 'Tiêu chuẩn', capacity: 4, description: '' },
});

const makeSlot = (tableId: string) => ({
  branchId: 'branch-1',
  tableId,
  date: '2026-12-20',
  time: '18:00',
});

describe('useTableHold', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-20T10:00:00.000Z'));
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('holds multiple tables, updates shared expiry, and releases a single table', () => {
    const { result, unmount } = renderHook(() => useTableHold('branch-1|2026-12-20|18:00|4|90'));
    const tableA = makeTable('t-1', 'A01');
    const tableB = makeTable('t-2', 'A02');
    const firstExpiry = Date.now() + 600_000;
    const secondExpiry = Date.now() + 900_000;

    act(() => {
      result.current.holdTable(tableA, makeSlot(tableA.id), firstExpiry);
      result.current.holdTable(tableB, makeSlot(tableB.id), secondExpiry);
    });

    expect(result.current.heldTables.map((t) => t.id)).toEqual(['t-1', 't-2']);
    expect(result.current.holdExpiresAt).toBe(secondExpiry);

    act(() => {
      result.current.releaseSingleTable('t-1', true);
    });

    expect(mockedReleaseTable).toHaveBeenCalledTimes(1);
    expect(mockedReleaseTable).toHaveBeenCalledWith(makeSlot('t-1'));
    expect(result.current.heldTables.map((t) => t.id)).toEqual(['t-2']);

    act(() => {
      result.current.releaseSingleTable('t-2', false);
    });

    expect(mockedReleaseTable).toHaveBeenCalledTimes(1);
    expect(result.current.heldTables).toEqual([]);
    expect(result.current.holdExpiresAt).toBeNull();
    unmount();
  });

  it('releases all held tables when selectionKey changes', () => {
    const { result, rerender, unmount } = renderHook(
      ({ key }) => useTableHold(key),
      { initialProps: { key: 'branch-1|2026-12-20|18:00|2|90' } },
    );

    act(() => {
      result.current.holdTable(makeTable('t-1', 'A01'), makeSlot('t-1'), Date.now() + 600_000);
    });

    rerender({ key: 'branch-1|2026-12-20|19:30|2|90' });

    expect(result.current.heldTables).toEqual([]);
    expect(mockedReleaseTable).toHaveBeenCalledWith(makeSlot('t-1'));
    expect(mockedToast).toHaveBeenCalledWith(
      'Bạn đã đổi thời gian/số khách nên các bàn đang giữ đã được nhả.',
      { icon: 'ℹ️' },
    );
    unmount();
  });

  it('clears held tables and notifies the user when hold countdown expires', () => {
    const { result, unmount } = renderHook(() => useTableHold('branch-1|2026-12-20|18:00|2|90'));

    act(() => {
      result.current.holdTable(makeTable('t-1', 'A01'), makeSlot('t-1'), Date.now() + 5_000);
    });

    expect(result.current.heldTables).toHaveLength(1);

    act(() => {
      vi.advanceTimersByTime(5_000);
    });

    expect(result.current.heldTables).toEqual([]);
    expect(result.current.holdExpiresAt).toBeNull();
    expect(mockedToast.error).toHaveBeenCalledWith(
      'Đã hết thời gian giữ bàn. Vui lòng chọn lại bàn.',
    );
    expect(mockedReleaseTable).not.toHaveBeenCalled();
    unmount();
  });

  it('releases held tables when unmounting unless clearHold(false) was called', () => {
    const first = renderHook(() => useTableHold('branch-1|2026-12-20|18:00|2|90'));
    act(() => {
      first.result.current.holdTable(makeTable('t-1', 'A01'), makeSlot('t-1'), Date.now() + 600_000);
    });
    first.unmount();

    expect(mockedReleaseTable).toHaveBeenCalledTimes(1);
    expect(mockedReleaseTable).toHaveBeenCalledWith(makeSlot('t-1'));

    mockedReleaseTable.mockClear();

    const second = renderHook(() => useTableHold('branch-1|2026-12-20|18:00|2|90'));
    act(() => {
      second.result.current.holdTable(makeTable('t-2', 'A02'), makeSlot('t-2'), Date.now() + 600_000);
      second.result.current.clearHold(false);
    });
    second.unmount();

    expect(mockedReleaseTable).not.toHaveBeenCalled();
  });
});
