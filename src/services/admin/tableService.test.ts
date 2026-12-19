import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '../api';
import { tableService } from './tableService';

vi.mock('../api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('services/admin/tableService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiClient.get).mockResolvedValue({ success: true, data: [] });
    vi.mocked(apiClient.post).mockResolvedValue({ success: true, data: {} });
    vi.mocked(apiClient.patch).mockResolvedValue({ success: true, data: {} });
    vi.mocked(apiClient.delete).mockResolvedValue({ success: true, data: null });
  });

  it('calls read endpoints for tables, turnover, and availability search', async () => {
    await tableService.getTables({ branchId: 'b1' });
    await tableService.getTablesByBranch('b1');
    await tableService.getTableTurnover('b1');
    await tableService.getTableById('t1');
    await tableService.searchAvailableTables({
      branchId: 'b1',
      date: '2026-12-20',
      time: '18:00',
      partySize: 4,
    });

    expect(apiClient.get).toHaveBeenCalledWith('/tables', { params: { branchId: 'b1' } });
    expect(apiClient.get).toHaveBeenCalledWith('/tables/branch/b1');
    expect(apiClient.get).toHaveBeenCalledWith('/tables/branch/b1/turnover');
    expect(apiClient.get).toHaveBeenCalledWith('/tables/t1');
    expect(apiClient.get).toHaveBeenCalledWith('/tables/search-available', {
      params: { branchId: 'b1', date: '2026-12-20', time: '18:00', partySize: 4 },
    });
  });

  it('calls write endpoints for status update, bulk clean, create, bulk create, update, and delete', async () => {
    await tableService.updateTableStatus('t1', 'AVAILABLE', 'Cleaned');
    await tableService.bulkCleanTables('b1', ['t1', 't2'], 'Shift start');
    await tableService.createTable({ tableNumber: 'T01' });
    await tableService.bulkCreateTables({
      branchId: 'b1',
      tableTypeId: 'tt1',
      quantity: 5,
      startNumber: 1,
      prefix: 'A',
      floor: 1,
      status: 'AVAILABLE',
    });
    await tableService.updateTable('t1', { tableNumber: 'T01-VIP' });
    await tableService.deleteTable('t1');

    expect(apiClient.patch).toHaveBeenCalledWith('/tables/t1/status', {
      status: 'AVAILABLE',
      note: 'Cleaned',
    });
    expect(apiClient.patch).toHaveBeenCalledWith('/tables/branch/b1/bulk-clean', {
      tableIds: ['t1', 't2'],
      note: 'Shift start',
    });
    expect(apiClient.post).toHaveBeenCalledWith('/tables', { tableNumber: 'T01' });
    expect(apiClient.post).toHaveBeenCalledWith(
      '/tables/bulk',
      expect.objectContaining({ branchId: 'b1', quantity: 5 }),
    );
    expect(apiClient.patch).toHaveBeenCalledWith('/tables/t1', { tableNumber: 'T01-VIP' });
    expect(apiClient.delete).toHaveBeenCalledWith('/tables/t1');
  });
});
