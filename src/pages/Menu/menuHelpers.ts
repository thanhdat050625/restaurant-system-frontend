import { IBranch } from '../../types/admin/branch.type';
import { IBranchMenuItem } from '../../types/admin/branch-menu.type';
import { PublicMenuDisplayItem } from '../../types/menuItem.type';

export const MENU_BRANCH_STORAGE_KEY = 'foodhub_menu_branch_id';

export const toMenuSlug = (str: string): string => {
  if (!str) return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
};

export const formatBranchAddress = (branch: Partial<IBranch> | null | undefined): string => {
  if (!branch) return '';
  if (typeof branch.address === 'string' && branch.address.trim()) {
    return branch.address.trim();
  }
  return [
    branch.streetAddress,
    branch.ward?.fullName || branch.ward?.name,
    branch.province?.name,
  ]
    .filter(Boolean)
    .join(', ');
};

export const extractBranchList = (response: unknown): IBranch[] => {
  if (Array.isArray(response)) return response as IBranch[];
  const typed = response as { data?: unknown } | null | undefined;
  const data = (typed?.data as { data?: unknown; items?: unknown } | unknown[] | undefined);
  if (Array.isArray(data)) return data as IBranch[];
  if (data && typeof data === 'object') {
    if (Array.isArray(data.data)) return data.data as IBranch[];
    if (Array.isArray(data.items)) return data.items as IBranch[];
  }
  return [];
};

const resolveComparisonOriginalPrice = (
  isPriceOverridden: boolean,
  effectivePrice: number,
  basePrice: number,
  rawOriginalPrice: number | null,
): number | null => {
  if (isPriceOverridden && effectivePrice < basePrice) {
    return basePrice;
  }
  if (rawOriginalPrice !== null && !Number.isNaN(rawOriginalPrice) && rawOriginalPrice > effectivePrice) {
    return rawOriginalPrice;
  }
  return null;
};

const resolveBranchItemPricing = (
  menuPrice: unknown,
  priceOverrideValue: unknown,
  originalPriceValue: unknown,
) => {
  const basePrice = Number(menuPrice);
  const hasOverride = priceOverrideValue !== null && priceOverrideValue !== undefined;
  const parsedOverride = hasOverride ? Number(priceOverrideValue) : null;
  const hasValidOverride = parsedOverride !== null && !Number.isNaN(parsedOverride);
  const effectivePrice = hasValidOverride ? parsedOverride : basePrice;
  const isPriceOverridden = hasValidOverride && parsedOverride !== basePrice;

  const rawOriginalPrice =
    originalPriceValue !== null && originalPriceValue !== undefined
      ? Number(originalPriceValue)
      : null;

  return {
    price: Number.isNaN(effectivePrice) ? 0 : effectivePrice,
    basePrice: Number.isNaN(basePrice) ? 0 : basePrice,
    originalPrice: resolveComparisonOriginalPrice(
      isPriceOverridden,
      effectivePrice,
      basePrice,
      rawOriginalPrice,
    ),
    priceOverride: parsedOverride,
    isPriceOverridden,
  };
};

export const normalizeBranchMenuItem = (
  branchItem: IBranchMenuItem,
  branchName?: string,
): PublicMenuDisplayItem | null => {
  const menuItem = branchItem.menuItem;
  if (!menuItem || !menuItem.isActive || !branchItem.isActive) {
    return null;
  }

  const pricing = resolveBranchItemPricing(
    menuItem.price,
    branchItem.priceOverride,
    menuItem.originalPrice,
  );

  return {
    id: menuItem.id,
    branchMenuItemId: branchItem.id,
    branchId: branchItem.branchId,
    branchName,
    name: menuItem.name,
    description: typeof menuItem.description === 'string' ? menuItem.description : '',
    ...pricing,
    image: typeof menuItem.imageUrl === 'string' ? menuItem.imageUrl : '',
    imageUrl: menuItem.imageUrl ?? null,
    categoryId: menuItem.categoryId,
    category: menuItem.category,
    isAvailable: Boolean(branchItem.isAvailable),
    isPopular: Boolean(menuItem.isFeatured),
    isFeatured: Boolean(menuItem.isFeatured),
    preparationTime: typeof menuItem.preparationTime === 'number' && menuItem.preparationTime > 0
      ? menuItem.preparationTime
      : null,
    rating: null,
    reviewCount: null,
    dietary: [],
    options: [],
  };
};
