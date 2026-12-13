import { describe, it, expect } from 'vitest';
import {
  toMenuSlug,
  formatBranchAddress,
  extractBranchList,
  normalizeBranchMenuItem,
} from './menuHelpers';
import type { IBranch } from '../../types/admin/branch.type';
import type { IBranchMenuItem } from '../../types/admin/branch-menu.type';

const createBranch = (overrides: Partial<IBranch> = {}): IBranch => ({
  id: 'br-1',
  name: 'FoodHub Q1',
  streetAddress: '123 Lê Lợi',
  provinceCode: '79',
  wardCode: '26734',
  phone: '0900000000',
  latitude: 10.77,
  longitude: 106.7,
  status: 'ACTIVE',
  ...overrides,
});

const createBranchMenuItem = (overrides: Partial<IBranchMenuItem> = {}): IBranchMenuItem => ({
  id: 'bmi-1',
  branchId: 'br-1',
  menuItemId: 'mi-1',
  isAvailable: true,
  isActive: true,
  priceOverride: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  menuItem: {
    id: 'mi-1',
    name: 'Lẩu Hải Sản',
    description: 'Nước dùng chua cay',
    price: 250000,
    originalPrice: 300000,
    imageUrl: 'https://cdn.test/lau.jpg',
    isFeatured: true,
    preparationTime: 20,
    isActive: true,
    categoryId: 'cat-1',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  ...overrides,
});

describe('menuHelpers', () => {
  describe('toMenuSlug', () => {
    it('normalizes Vietnamese diacritics, đ/Đ, punctuation, and spaces', () => {
      expect(toMenuSlug('')).toBe('');
      expect(toMenuSlug('  Đồ Uống & Tráng Miệng!  ')).toBe('do-uong-trang-mieng');
      expect(toMenuSlug('Món   Nướng  BBQ')).toBe('mon-nuong-bbq');
    });
  });

  describe('formatBranchAddress', () => {
    it('returns empty string for nullish branch', () => {
      expect(formatBranchAddress(null)).toBe('');
      expect(formatBranchAddress(undefined)).toBe('');
    });

    it('prefers trimmed string address when provided', () => {
      expect(formatBranchAddress(createBranch({ address: '  45 Nguyễn Huệ, Q1  ' }))).toBe(
        '45 Nguyễn Huệ, Q1',
      );
    });

    it('composes streetAddress, ward fullName/name, and province name', () => {
      expect(
        formatBranchAddress(
          createBranch({
            ward: { code: '1', name: 'Bến Nghé', fullName: 'Phường Bến Nghé', level: 'Phường', provinceCode: '79' },
            province: { code: '79', name: 'TP.HCM', level: 'Thành phố' },
          }),
        ),
      ).toBe('123 Lê Lợi, Phường Bến Nghé, TP.HCM');
    });
  });

  describe('extractBranchList', () => {
    const branch = createBranch();

    it('extracts arrays from supported API payload shapes', () => {
      expect(extractBranchList([branch])).toEqual([branch]);
      expect(extractBranchList({ data: [branch] })).toEqual([branch]);
      expect(extractBranchList({ data: { data: [branch] } })).toEqual([branch]);
      expect(extractBranchList({ data: { items: [branch] } })).toEqual([branch]);
      expect(extractBranchList(null)).toEqual([]);
      expect(extractBranchList({ data: {} })).toEqual([]);
    });
  });

  describe('normalizeBranchMenuItem', () => {
    it('returns null if branch item or menu item is inactive', () => {
      expect(normalizeBranchMenuItem(createBranchMenuItem({ isActive: false }))).toBeNull();
      const base = createBranchMenuItem();
      expect(
        normalizeBranchMenuItem(
          createBranchMenuItem({
            menuItem: { ...base.menuItem, isActive: false },
          }),
        ),
      ).toBeNull();
    });

    it('calculates base price and comparison originalPrice when not overridden', () => {
      const normalized = normalizeBranchMenuItem(createBranchMenuItem(), 'FoodHub Q1');
      expect(normalized).toMatchObject({
        id: 'mi-1',
        branchMenuItemId: 'bmi-1',
        branchId: 'br-1',
        branchName: 'FoodHub Q1',
        price: 250000,
        basePrice: 250000,
        originalPrice: 300000,
        priceOverride: null,
        isPriceOverridden: false,
        isAvailable: true,
        isPopular: true,
        isFeatured: true,
        preparationTime: 20,
      });
    });

    it('uses priceOverride and sets basePrice as originalPrice when discounted by branch', () => {
      const normalized = normalizeBranchMenuItem(
        createBranchMenuItem({ priceOverride: '199000' }),
      );
      expect(normalized?.price).toBe(199000);
      expect(normalized?.basePrice).toBe(250000);
      expect(normalized?.originalPrice).toBe(250000);
      expect(normalized?.isPriceOverridden).toBe(true);
    });

    it('drops comparison originalPrice when override is higher than menuItem originalPrice', () => {
      const normalized = normalizeBranchMenuItem(
        createBranchMenuItem({ priceOverride: 320000 }),
      );
      expect(normalized?.price).toBe(320000);
      expect(normalized?.originalPrice).toBeNull();
      expect(normalized?.isPriceOverridden).toBe(true);
    });

    it('normalizes zero/invalid preparationTime to null', () => {
      const base = createBranchMenuItem();
      const normalized = normalizeBranchMenuItem(
        createBranchMenuItem({
          menuItem: { ...base.menuItem, preparationTime: 0 },
        }),
      );
      expect(normalized?.preparationTime).toBeNull();
    });
  });
});
