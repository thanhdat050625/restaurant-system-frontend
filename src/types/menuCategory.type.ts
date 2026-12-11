export interface MenuCategory {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string | null;
  isActive: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMenuCategoryInput {
  name: string;
  description?: string;
  imageUrl?: string | null;
  isActive?: boolean;
  order?: number;
}

export type UpdateMenuCategoryInput = Partial<CreateMenuCategoryInput>;

export interface QueryMenuCategoriesParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  includeInactive?: boolean;
}
