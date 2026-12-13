import apiClient from '../api';
import { cachedRequest, invalidateCacheByPrefix } from '../../utils/requestCache';
import { ApiResponse } from '../../types/api-response.type';
import { IBranch, QueryBranchParams } from '../../types/admin/branch.type';
import {
  IBranchOperatingHours,
  IUpdateBranchOperatingHours,
  IBranchCapacityStats,
} from '../../types/admin/branch-operating-hours.type';

const BRANCH_CACHE_TTL_MS = 45_000;
const LOCATION_CACHE_TTL_MS = 5 * 60_000;

export const branchService = {
  getBranches: async (params?: QueryBranchParams): Promise<ApiResponse<IBranch[]>> => {
    const key = `branches:${JSON.stringify(params ?? {})}`;
    return cachedRequest(key, BRANCH_CACHE_TTL_MS, () =>
      apiClient.get('/restaurants/branches', { params }),
    );
  },

  getBranchById: async (id: string): Promise<ApiResponse<IBranch>> => {
    return cachedRequest(`branches:id:${id}`, BRANCH_CACHE_TTL_MS, () =>
      apiClient.get(`/restaurants/branches/${id}`),
    );
  },

  createBranch: async (data: Partial<IBranch>): Promise<ApiResponse<IBranch>> => {
    const res = await apiClient.post('/restaurants/branches', data);
    invalidateCacheByPrefix('branches:');
    return res;
  },

  updateBranch: async (id: string, data: Partial<IBranch>): Promise<ApiResponse<IBranch>> => {
    const res = await apiClient.patch(`/restaurants/branches/${id}`, data);
    invalidateCacheByPrefix('branches:');
    return res;
  },

  deleteBranch: async (id: string): Promise<ApiResponse<null>> => {
    const res = await apiClient.delete(`/restaurants/branches/${id}`);
    invalidateCacheByPrefix('branches:');
    return res;
  },

  getProvinces: async (): Promise<ApiResponse<any>> => {
    return cachedRequest('locations:provinces', LOCATION_CACHE_TTL_MS, () =>
      apiClient.get('/restaurants/branches/locations/provinces'),
    );
  },

  getWardsByProvince: async (code: string): Promise<ApiResponse<any>> => {
    return cachedRequest(`locations:wards:${code}`, LOCATION_CACHE_TTL_MS, () =>
      apiClient.get(`/restaurants/branches/locations/provinces/${code}/wards`),
    );
  },

  getOperatingHours: async (branchId: string): Promise<ApiResponse<IBranchOperatingHours>> => {
    return await apiClient.get(`/restaurants/branches/${branchId}/operating-hours`);
  },

  updateOperatingHours: async (
    branchId: string,
    data: IUpdateBranchOperatingHours,
  ): Promise<ApiResponse<IBranchOperatingHours>> => {
    const payload: IUpdateBranchOperatingHours = {
      openingTime: data.openingTime,
      closingTime: data.closingTime,
      slotDurationMinutes: data.slotDurationMinutes,
      dailyHours: data.dailyHours?.map((item) => ({
        dayOfWeek: item.dayOfWeek,
        openTime: item.openTime,
        closeTime: item.closeTime,
        isOpen: item.isOpen,
      })),
    };
    return await apiClient.put(`/restaurants/branches/${branchId}/operating-hours`, payload);
  },

  getCapacity: async (branchId: string): Promise<ApiResponse<IBranchCapacityStats>> => {
    return await apiClient.get(`/restaurants/branches/${branchId}/capacity`);
  },
};
