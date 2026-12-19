import apiClient from '../api';
import { ApiResponse } from '../../types/api-response.type';
import { ITable, QueryRestaurantTableParams, SearchAvailableTablesParams } from '../../types/admin/table.type';

export interface ITableTurnoverSummary {
  total: number;
  available: number;
  occupied: number;
  dirty: number;
  maintenance: number;
  occupancyRate: number;
}

export interface ITableTurnoverResponse {
  branchId: string;
  summary: ITableTurnoverSummary;
  floors: {
    floor: number;
    tables: ITable[];
  }[];
}

export interface IBulkCreateTablesDto {
  branchId: string;
  tableTypeId: string;
  quantity: number;
  startNumber: number;
  prefix: string;
  floor: number;
  status: ITable['status'];
  note?: string;
}

export const tableService = {
  getTables: async (params?: QueryRestaurantTableParams): Promise<ApiResponse<ITable[]>> => {
    return await apiClient.get<ApiResponse<ITable[]>>('/tables', { params });
  },

  getTablesByBranch: async (branchId: string): Promise<ApiResponse<ITable[]>> => {
    return await apiClient.get<ApiResponse<ITable[]>>(`/tables/branch/${branchId}`);
  },

  getTableTurnover: async (branchId: string): Promise<ApiResponse<ITableTurnoverResponse>> => {
    return await apiClient.get<ApiResponse<ITableTurnoverResponse>>(`/tables/branch/${branchId}/turnover`);
  },

  updateTableStatus: async (
    id: string,
    status: string,
    note?: string,
  ): Promise<ApiResponse<ITable>> => {
    return await apiClient.patch<ApiResponse<ITable>>(`/tables/${id}/status`, { status, note });
  },

  bulkCleanTables: async (
    branchId: string,
    tableIds?: string[],
    note?: string,
  ): Promise<ApiResponse<{ count: number; message: string; cleanedTables: ITable[] }>> => {
    return await apiClient.patch<ApiResponse<{ count: number; message: string; cleanedTables: ITable[] }>>(`/tables/branch/${branchId}/bulk-clean`, { tableIds, note });
  },

  getTableById: async (id: string): Promise<ApiResponse<ITable>> => {
    return await apiClient.get<ApiResponse<ITable>>(`/tables/${id}`);
  },

  /**
   * Tìm kiếm bàn trống theo chi nhánh, số khách, tầng (kèm trạng thái lock thời gian thực)
   */
  searchAvailableTables: async (params: SearchAvailableTablesParams): Promise<ApiResponse<ITable[]>> => {
    return await apiClient.get<ApiResponse<ITable[]>>('/tables/search-available', { params });
  },

  createTable: async (data: Partial<ITable>): Promise<ApiResponse<ITable>> => {
    return await apiClient.post<ApiResponse<ITable>>('/tables', data);
  },

  bulkCreateTables: async (
    data: IBulkCreateTablesDto,
  ): Promise<ApiResponse<{ message: string; count: number }>> => {
    return await apiClient.post<ApiResponse<{ message: string; count: number }>>('/tables/bulk', data);
  },

  updateTable: async (id: string, data: Partial<ITable>): Promise<ApiResponse<ITable>> => {
    return await apiClient.patch<ApiResponse<ITable>>(`/tables/${id}`, data);
  },

  deleteTable: async (id: string): Promise<ApiResponse<null>> => {
    return await apiClient.delete<ApiResponse<null>>(`/tables/${id}`);
  },
};
