import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '../api';
import { invalidateCacheByPrefix, clearRequestCache } from '../../utils/requestCache';
import { branchService } from './branchService';

vi.mock('../api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('../../utils/requestCache', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/requestCache')>();
  return {
    ...actual,
    invalidateCacheByPrefix: vi.fn(),
  };
});

describe('services/admin/branchService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearRequestCache();
    vi.mocked(apiClient.get).mockResolvedValue({ success: true, data: [] });
    vi.mocked(apiClient.post).mockResolvedValue({ success: true, data: { id: 'b1' } });
    vi.mocked(apiClient.patch).mockResolvedValue({ success: true, data: { id: 'b1' } });
    vi.mocked(apiClient.put).mockResolvedValue({ success: true, data: {} });
    vi.mocked(apiClient.delete).mockResolvedValue({ success: true, data: null });
  });

  it('fetches branches, locations, operating hours, and capacity', async () => {
    await branchService.getBranches({ page: 1 });
    await branchService.getBranchById('b1');
    await branchService.getProvinces();
    await branchService.getWardsByProvince('79');
    await branchService.getOperatingHours('b1');
    await branchService.getCapacity('b1');

    expect(apiClient.get).toHaveBeenCalledWith('/restaurants/branches', { params: { page: 1 } });
    expect(apiClient.get).toHaveBeenCalledWith('/restaurants/branches/b1');
    expect(apiClient.get).toHaveBeenCalledWith('/restaurants/branches/locations/provinces');
    expect(apiClient.get).toHaveBeenCalledWith('/restaurants/branches/locations/provinces/79/wards');
    expect(apiClient.get).toHaveBeenCalledWith('/restaurants/branches/b1/operating-hours');
    expect(apiClient.get).toHaveBeenCalledWith('/restaurants/branches/b1/capacity');
  });

  it('invalidates branch cache on mutations and maps operating hours payload', async () => {
    await branchService.createBranch({ name: 'CN1' });
    await branchService.updateBranch('b1', { name: 'CN1 Updated' });
    await branchService.deleteBranch('b1');

    expect(invalidateCacheByPrefix).toHaveBeenCalledTimes(3);
    expect(invalidateCacheByPrefix).toHaveBeenCalledWith('branches:');

    await branchService.updateOperatingHours('b1', {
      openingTime: '09:00',
      closingTime: '22:00',
      slotDurationMinutes: 60,
      dailyHours: [{ dayOfWeek: 1, openTime: '09:00', closeTime: '22:00', isOpen: true }],
    });
    expect(apiClient.put).toHaveBeenCalledWith('/restaurants/branches/b1/operating-hours', {
      openingTime: '09:00',
      closingTime: '22:00',
      slotDurationMinutes: 60,
      dailyHours: [{ dayOfWeek: 1, openTime: '09:00', closeTime: '22:00', isOpen: true }],
    });
  });
});
