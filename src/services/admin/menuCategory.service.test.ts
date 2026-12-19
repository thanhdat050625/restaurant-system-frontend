import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '../api';
import { invalidateCacheByPrefix } from '../../utils/requestCache';
import { menuCategoryService } from './menuCategory.service';

vi.mock('../api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('../../utils/requestCache', () => ({
  invalidateCacheByPrefix: vi.fn(),
}));

describe('services/admin/menuCategory.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes boolean and object params on getAll and calls getById', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ success: true, data: [] });

    await menuCategoryService.getAll(true);
    expect(apiClient.get).toHaveBeenCalledWith('/menu-categories', {
      params: { includeInactive: true },
    });

    await menuCategoryService.getAll({ page: 2, limit: 10 });
    expect(apiClient.get).toHaveBeenCalledWith('/menu-categories', {
      params: { page: 2, limit: 10 },
    });

    await menuCategoryService.getById('cat-1');
    expect(apiClient.get).toHaveBeenCalledWith('/menu-categories/cat-1');
  });

  it('invalidates menu-categories cache after create, update, and delete', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ success: true, data: { id: '1' } });
    vi.mocked(apiClient.patch).mockResolvedValue({ success: true, data: { id: '1' } });
    vi.mocked(apiClient.delete).mockResolvedValue({ success: true, data: { id: '1' } });

    await menuCategoryService.create({ name: 'Lẩu' });
    await menuCategoryService.update('1', { name: 'Lẩu Thái' });
    await menuCategoryService.delete('1');

    expect(invalidateCacheByPrefix).toHaveBeenCalledTimes(3);
    expect(invalidateCacheByPrefix).toHaveBeenCalledWith('menu-categories:');
  });
});
