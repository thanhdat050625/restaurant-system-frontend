import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './api';
import { publicMenuService } from './publicMenuService';
import { clearRequestCache } from '../utils/requestCache';
import type { IBranchMenuItem } from '../types/admin/branch-menu.type';
import type { MenuCategory } from '../types/menuCategory.type';
import type { MenuItem } from '../types/menuItem.type';

vi.mock('./api', () => ({
  default: {
    get: vi.fn(),
  },
}));

const mockedGet = vi.mocked(apiClient.get);

const category: MenuCategory = {
  id: 'cat-1',
  name: 'Khai vị',
  isActive: true,
  order: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const menuItem: MenuItem = {
  id: 'item-1',
  name: 'Chả Giò Hải Sản',
  description: 'Giòn rụm',
  price: 75000,
  isFeatured: true,
  isActive: true,
  categoryId: 'cat-1',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const branchMenuItem: IBranchMenuItem = {
  id: 'bm-1',
  branchId: 'b-1',
  menuItemId: 'item-1',
  isAvailable: true,
  isActive: true,
  priceOverride: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  menuItem,
};

describe('publicMenuService', () => {
  beforeEach(() => {
    clearRequestCache();
    vi.clearAllMocks();
  });

  it('caches categories and menu items and unwraps array or items payloads', async () => {
    mockedGet.mockResolvedValueOnce({ data: [category] });
    const firstCategories = await publicMenuService.getCategories();
    const secondCategories = await publicMenuService.getCategories();

    expect(firstCategories).toEqual([category]);
    expect(secondCategories).toEqual([category]);
    expect(mockedGet).toHaveBeenCalledTimes(1);

    mockedGet.mockResolvedValueOnce({ data: { items: [menuItem] } });
    const items = await publicMenuService.getMenuItems({ categoryId: 'cat-1', search: 'Chả' });
    expect(items).toEqual([menuItem]);
    expect(mockedGet).toHaveBeenLastCalledWith('/menu-items', {
      params: {
        includeInactive: false,
        limit: 100,
        page: 1,
        categoryId: 'cat-1',
        search: 'Chả',
        isFeatured: undefined,
      },
    });
  });

  it('fetches and merges multiple pages for public branch menu when caller omits page', async () => {
    const secondItem: IBranchMenuItem = { ...branchMenuItem, id: 'bm-2', menuItemId: 'item-2' };
    mockedGet
      .mockResolvedValueOnce({
        data: {
          branch: { id: 'b-1', name: 'FoodHub Q1', address: '123 Lê Lợi' },
          items: [branchMenuItem],
          meta: {
            page: 1,
            limit: 1,
            totalItems: 2,
            totalPages: 2,
            hasNextPage: true,
            hasPrevPage: false,
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          branch: { id: 'b-1', name: 'FoodHub Q1', address: '123 Lê Lợi' },
          items: [secondItem],
        },
      });

    const result = await publicMenuService.getPublicBranchMenu('b-1', { limit: 1 });
    expect(result.branch?.id).toBe('b-1');
    expect(result.items).toEqual([branchMenuItem, secondItem]);
    expect(mockedGet).toHaveBeenCalledTimes(2);
    expect(mockedGet).toHaveBeenNthCalledWith(2, '/branches/b-1/menu/public', {
      params: { limit: 1, page: 2 },
    });
  });

  it('returns single page payload when page is specified and handles getMenuItemById errors', async () => {
    mockedGet.mockResolvedValueOnce({
      data: [branchMenuItem],
      meta: {
        page: 1,
        limit: 10,
        totalItems: 12,
        totalPages: 2,
        hasNextPage: true,
        hasPrevPage: false,
      },
    });

    const single = await publicMenuService.getPublicBranchMenu('b-1', { page: 1 });
    expect(single.items).toEqual([branchMenuItem]);
    expect(mockedGet).toHaveBeenCalledTimes(1);

    mockedGet.mockResolvedValueOnce({ data: menuItem });
    expect(await publicMenuService.getMenuItemById('item-1')).toEqual(menuItem);

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockedGet.mockRejectedValueOnce(new Error('not found'));
    expect(await publicMenuService.getMenuItemById('missing')).toBeNull();
    errorSpy.mockRestore();
  });
});
