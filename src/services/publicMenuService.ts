import apiClient from './api';
import { cachedRequest } from '../utils/requestCache';
import { ApiResponse, PaginationMeta } from '../types/api-response.type';
import { MenuCategory } from '../types/menuCategory.type';
import { MenuItem } from '../types/menuItem.type';
import { IBranchInfo, IBranchMenuItem, IBranchMenuResponse } from '../types/admin/branch-menu.type';

export interface IQueryMenuItemsPublic {
  categoryId?: string;
  search?: string;
  isFeatured?: boolean;
  page?: number;
  limit?: number;
}

export interface IQueryPublicBranchMenu {
  categoryId?: string;
  search?: string;
  isAvailable?: boolean;
  page?: number;
  limit?: number;
}

export interface IPublicBranchMenuResult {
  branch: IBranchInfo | null;
  items: IBranchMenuItem[];
  meta: PaginationMeta | null;
}

const MAX_PUBLIC_MENU_PAGES = 10;

const extractList = <T>(response: unknown): T[] => {
  if (Array.isArray(response)) return response as T[];
  const typed = response as { data?: unknown } | null | undefined;
  if (Array.isArray(typed?.data)) return typed.data as T[];
  const nested = typed?.data as { items?: unknown } | null | undefined;
  if (Array.isArray(nested?.items)) return nested.items as T[];
  return [];
};

const extractBranchMenuPayload = (
  response: ApiResponse<IBranchMenuResponse> | IBranchMenuResponse | unknown,
): IPublicBranchMenuResult => {
  const topLevel = response as {
    data?: IBranchMenuResponse | IBranchMenuItem[];
    meta?: PaginationMeta;
    branch?: IBranchInfo;
    items?: IBranchMenuItem[];
  } | null;

  const payload = topLevel?.data !== undefined ? topLevel.data : topLevel;

  if (Array.isArray(payload)) {
    return {
      branch: topLevel?.branch ?? null,
      items: payload,
      meta: topLevel?.meta ?? null,
    };
  }

  const branchPayload = payload as Partial<IBranchMenuResponse> | null | undefined;
  return {
    branch: branchPayload?.branch ?? null,
    items: Array.isArray(branchPayload?.items) ? branchPayload.items : [],
    meta: topLevel?.meta ?? branchPayload?.meta ?? null,
  };
};

const CATALOG_CACHE_TTL_MS = 45_000;

export const publicMenuService = {
  /**
   * Lấy danh sách danh mục món ăn chuỗi đang hoạt động
   */
  getCategories: async (): Promise<MenuCategory[]> => {
    try {
      const response = await cachedRequest(
        'menu-categories:public',
        CATALOG_CACHE_TTL_MS,
        () =>
          apiClient.get<ApiResponse<MenuCategory[]>>('/menu-categories', {
            params: { includeInactive: false, limit: 100 },
          }),
      );
      return extractList<MenuCategory>(response);
    } catch (error) {
      console.error('Failed to fetch menu categories:', error);
      return [];
    }
  },

  /**
   * Lấy danh sách món ăn chuỗi công khai
   */
  getMenuItems: async (params?: IQueryMenuItemsPublic): Promise<MenuItem[]> => {
    try {
      const queryParams = {
        includeInactive: false,
        limit: params?.limit ?? 100,
        page: params?.page ?? 1,
        categoryId: params?.categoryId,
        search: params?.search,
        isFeatured: params?.isFeatured,
      };
      const response = await cachedRequest(
        `menu-items:public:${JSON.stringify(queryParams)}`,
        CATALOG_CACHE_TTL_MS,
        () => apiClient.get<ApiResponse<MenuItem[]>>('/menu-items', { params: queryParams }),
      );
      return extractList<MenuItem>(response);
    } catch (error) {
      console.error('Failed to fetch menu items:', error);
      return [];
    }
  },

  /**
   * Lấy thực đơn công khai theo chi nhánh (có giá ghi đè và trạng thái phục vụ)
   */
  getPublicBranchMenu: async (
    branchId: string,
    params?: IQueryPublicBranchMenu,
  ): Promise<IPublicBranchMenuResult> => {
    const limit = Math.min(params?.limit ?? 100, 100);
    const firstPage = params?.page ?? 1;

    const firstRes = await apiClient.get<ApiResponse<IBranchMenuResponse>>(
      `/branches/${branchId}/menu/public`,
      {
        params: {
          ...params,
          page: firstPage,
          limit,
        },
      },
    );

    const parsed = extractBranchMenuPayload(firstRes);

    // Nếu caller chỉ yêu cầu 1 trang cụ thể hoặc dữ liệu chỉ có 1 trang thì trả về luôn
    if (params?.page || !parsed.meta || parsed.meta.totalPages <= 1) {
      return parsed;
    }

    const totalPages = Math.min(parsed.meta.totalPages, MAX_PUBLIC_MENU_PAGES);
    const remainingRequests: Promise<ApiResponse<IBranchMenuResponse>>[] = [];
    for (let page = 2; page <= totalPages; page += 1) {
      remainingRequests.push(
        apiClient.get<ApiResponse<IBranchMenuResponse>>(`/branches/${branchId}/menu/public`, {
          params: {
            ...params,
            page,
            limit,
          },
        }),
      );
    }

    const remainingResponses = await Promise.all(remainingRequests);
    const allItems = [...parsed.items];
    for (const res of remainingResponses) {
      const nextParsed = extractBranchMenuPayload(res);
      allItems.push(...nextParsed.items);
    }

    return {
      branch: parsed.branch,
      items: allItems,
      meta: parsed.meta,
    };
  },

  /**
   * Lấy chi tiết một món ăn
   */
  getMenuItemById: async (id: string): Promise<MenuItem | null> => {
    try {
      const response = await apiClient.get<ApiResponse<MenuItem>>(`/menu-items/${id}`);
      const payload = response as { data?: MenuItem } | MenuItem;
      if (payload && typeof payload === 'object' && 'data' in payload && payload.data) {
        return payload.data;
      }
      return (payload as MenuItem) || null;
    } catch (error) {
      console.error(`Failed to fetch menu item ${id}:`, error);
      return null;
    }
  },
};
