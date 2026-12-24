import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDashboardStats } from './useDashboardStats';
import { branchService } from '../../../services/admin/branchService';
import { tableService } from '../../../services/admin/tableService';
import { tableTypeService } from '../../../services/admin/tableTypeService';
import { menuCategoryService } from '../../../services/admin/menuCategory.service';
import { menuItemService } from '../../../services/admin/menuItem.service';
import type { IBranch } from '../../../types/admin/branch.type';
import type { ITable } from '../../../types/admin/table.type';

vi.mock('../../../services/admin/branchService', () => ({
  branchService: { getBranches: vi.fn() },
}));

vi.mock('../../../services/admin/tableService', () => ({
  tableService: { getTables: vi.fn() },
}));

vi.mock('../../../services/admin/tableTypeService', () => ({
  tableTypeService: { getTableTypes: vi.fn() },
}));

vi.mock('../../../services/admin/menuCategory.service', () => ({
  menuCategoryService: { getAll: vi.fn() },
}));

vi.mock('../../../services/admin/menuItem.service', () => ({
  menuItemService: { getAll: vi.fn() },
}));

const mockedGetBranches = vi.mocked(branchService.getBranches);
const mockedGetTables = vi.mocked(tableService.getTables);
const mockedGetTableTypes = vi.mocked(tableTypeService.getTableTypes);
const mockedGetCategories = vi.mocked(menuCategoryService.getAll);
const mockedGetMenuItems = vi.mocked(menuItemService.getAll);

describe('useDashboardStats', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('requests tables within backend max limit (<= 500) and aggregates table counts per branch', async () => {
    const branches: IBranch[] = [
      {
        id: 'branch-1',
        name: 'FoodHub Quận 1',
        streetAddress: '123 Lê Lợi',
        provinceCode: '79',
        wardCode: '26734',
        phone: '0909000001',
        latitude: 10.77,
        longitude: 106.7,
        status: 'ACTIVE',
      },
      {
        id: 'branch-2',
        name: 'FoodHub Thủ Đức',
        streetAddress: '01 Võ Văn Ngân',
        provinceCode: '79',
        wardCode: '26800',
        phone: '0909000002',
        latitude: 10.85,
        longitude: 106.77,
        status: 'ACTIVE',
      },
    ];
    const tables: ITable[] = [
      { id: 't1', tableNumber: 'T1-01', floor: 1, status: 'AVAILABLE', branchId: 'branch-1', tableTypeId: 'tt-1' },
      { id: 't2', tableNumber: 'T1-02', floor: 1, status: 'AVAILABLE', branchId: 'branch-1', tableTypeId: 'tt-1' },
      { id: 't3', tableNumber: 'T2-01', floor: 1, status: 'OCCUPIED', branchId: 'branch-2', tableTypeId: 'tt-1' },
    ];

    mockedGetBranches.mockResolvedValueOnce({ success: true, message: 'ok', data: branches });
    mockedGetTables.mockResolvedValueOnce({ success: true, message: 'ok', data: tables });
    mockedGetTableTypes.mockResolvedValueOnce({ success: true, message: 'ok', data: [] });
    mockedGetCategories.mockResolvedValueOnce({ success: true, message: 'ok', data: [] } as never);
    mockedGetMenuItems.mockResolvedValueOnce({ success: true, message: 'ok', data: [] } as never);

    const { result } = renderHook(() => useDashboardStats());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(mockedGetTables).toHaveBeenCalledWith({ limit: 500 });
    expect(result.current.tables).toHaveLength(3);
    expect(result.current.tablesPerBranch.map((b) => ({ id: b.id, tableCount: b.tableCount }))).toEqual([
      { id: 'branch-1', tableCount: 2 },
      { id: 'branch-2', tableCount: 1 },
    ]);
  });
});
