import apiClient from '../api';
import { ApiResponse } from '../../types/api-response.type';
import { IQueryRevenueParams, IRevenueStatistics } from '../../types/admin/statistics.type';

export const statisticsService = {
  getRevenueStatistics: async (params: IQueryRevenueParams): Promise<ApiResponse<IRevenueStatistics>> => {
    return await apiClient.get('/statistics/revenue', { params });
  },
};
