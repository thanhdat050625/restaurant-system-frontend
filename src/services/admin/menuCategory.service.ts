import apiClient from '../api';
import { invalidateCacheByPrefix } from '../../utils/requestCache';
import { ApiResponse } from '../../types/api-response.type';
import {
  MenuCategory,
  CreateMenuCategoryInput,
  UpdateMenuCategoryInput,
  QueryMenuCategoriesParams,
} from '../../types/menuCategory.type';

export const menuCategoryService = {
  getAll: (params?: QueryMenuCategoriesParams | boolean): Promise<ApiResponse<MenuCategory[]>> => {
    let queryParams: QueryMenuCategoriesParams = {};
    if (typeof params === 'boolean') {
      queryParams = { includeInactive: params };
    } else if (params) {
      queryParams = params;
    }
    return apiClient.get('/menu-categories', { params: queryParams });
  },

  getById: (id: string): Promise<ApiResponse<MenuCategory>> => {
    return apiClient.get(`/menu-categories/${id}`);
  },

  create: async (data: CreateMenuCategoryInput): Promise<ApiResponse<MenuCategory>> => {
    const res = await apiClient.post('/menu-categories', data);
    invalidateCacheByPrefix('menu-categories:');
    return res;
  },

  update: async (id: string, data: UpdateMenuCategoryInput): Promise<ApiResponse<MenuCategory>> => {
    const res = await apiClient.patch(`/menu-categories/${id}`, data);
    invalidateCacheByPrefix('menu-categories:');
    return res;
  },

  delete: async (id: string): Promise<ApiResponse<MenuCategory>> => {
    const res = await apiClient.delete(`/menu-categories/${id}`);
    invalidateCacheByPrefix('menu-categories:');
    return res;
  },
};
