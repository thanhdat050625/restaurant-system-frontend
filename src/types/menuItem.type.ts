import { MenuCategory } from './menuCategory.type';

export interface MenuItem {
  id: string;
  name: string;
  description?: string | null;
  price: number | string;
  originalPrice?: number | string | null;
  imageUrl?: string | null;
  isFeatured: boolean;
  preparationTime?: number | null;
  isActive: boolean;
  categoryId: string;
  category?: MenuCategory;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMenuItemInput {
  name: string;
  description?: string;
  price: number;
  originalPrice?: number;
  imageUrl?: string | null;
  isFeatured?: boolean;
  preparationTime?: number;
  categoryId: string;
  isActive?: boolean;
}

export type UpdateMenuItemInput = Partial<CreateMenuItemInput>;

export interface QueryMenuItemsParams {
  page?: number;
  limit?: number;
  categoryId?: string;
  search?: string;
  isFeatured?: boolean;
  includeInactive?: boolean;
}

export interface BranchMenuItem {
  id: string;
  branchId: string;
  menuItemId: string;
  isAvailable: boolean;
  isActive: boolean;
  priceOverride?: number | string | null;
  menuItem?: MenuItem;
  createdAt: string;
  updatedAt: string;
}

export interface PublicMenuOption {
  name: string;
  priceAdd: number;
}

export interface PublicMenuDisplayItem {
  id: string;
  branchMenuItemId?: string;
  branchId?: string;
  branchName?: string;
  name: string;
  description: string;
  price: number;
  basePrice: number;
  originalPrice: number | null;
  priceOverride: number | null;
  isPriceOverridden: boolean;
  image: string;
  imageUrl?: string | null;
  categoryId: string;
  category?: MenuCategory;
  isAvailable: boolean;
  isPopular: boolean;
  isFeatured: boolean;
  isNew?: boolean;
  preparationTime: number | null;
  rating: number | null;
  reviewCount: number | null;
  dietary: string[];
  options: PublicMenuOption[];
}
