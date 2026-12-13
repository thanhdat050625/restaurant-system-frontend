import apiClient from '../api';
import { invalidateCacheByPrefix } from '../../utils/requestCache';
import { MenuItem, CreateMenuItemInput, UpdateMenuItemInput, QueryMenuItemsParams } from '../../types/menuItem.type';

export const menuItemService = {
  getAll: (params?: QueryMenuItemsParams) => {
    const query = new URLSearchParams();
    if (params?.categoryId) query.append('categoryId', params.categoryId);
    if (params?.search) query.append('search', params.search);
    if (params?.isFeatured !== undefined) query.append('isFeatured', String(params.isFeatured));
    if (params?.includeInactive !== undefined) query.append('includeInactive', String(params.includeInactive));

    const queryString = query.toString();
    return apiClient.get<MenuItem[]>(`/menu-items${queryString ? `?${queryString}` : ''}`);
  },

  getById: (id: string) => {
    return apiClient.get<MenuItem>(`/menu-items/${id}`);
  },

  create: async (data: CreateMenuItemInput) => {
    const res = await apiClient.post<MenuItem>('/menu-items', data);
    invalidateCacheByPrefix('menu-items:');
    return res;
  },

  update: async (id: string, data: UpdateMenuItemInput) => {
    const res = await apiClient.patch<MenuItem>(`/menu-items/${id}`, data);
    invalidateCacheByPrefix('menu-items:');
    return res;
  },

  delete: async (id: string) => {
    const res = await apiClient.delete<MenuItem>(`/menu-items/${id}`);
    invalidateCacheByPrefix('menu-items:');
    return res;
  },
};
