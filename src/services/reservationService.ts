import apiClient from './api';
import { ApiResponse, PaginationMeta } from '../types/api-response.type';
import { PaymentProvider } from '../types/payment.type';
import {
  ICreateReservationDto,
  IReservation,
  IAvailableSlotsResponse,
  IQueryAvailableSlotsParams,
  IPreOrderItem,
  IReservationBill,
} from '../types/reservation.type';

export const reservationService = {
  createReservation: async (
    data: ICreateReservationDto,
  ): Promise<ApiResponse<IReservation>> => {
    return await apiClient.post<ApiResponse<IReservation>>('/reservations', data);
  },

  getAvailableSlots: async (
    params: IQueryAvailableSlotsParams,
  ): Promise<ApiResponse<IAvailableSlotsResponse>> => {
    return await apiClient.get<ApiResponse<IAvailableSlotsResponse>>('/reservations/available-slots', { params });
  },

  getReservations: async (
    params?: Record<string, string | number | boolean | undefined>,
  ): Promise<ApiResponse<{ items: IReservation[]; meta: PaginationMeta }>> => {
    return await apiClient.get<ApiResponse<{ items: IReservation[]; meta: PaginationMeta }>>('/reservations', { params });
  },

  getMyReservations: async (params?: {
    timeline?: 'UPCOMING' | 'PAST';
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<{ items: IReservation[]; meta: PaginationMeta }>> => {
    return await apiClient.get<ApiResponse<{ items: IReservation[]; meta: PaginationMeta }>>('/reservations/my-history', { params });
  },

  getReservationById: async (id: string): Promise<ApiResponse<IReservation>> => {
    return await apiClient.get<ApiResponse<IReservation>>(`/reservations/${id}`);
  },

  cancelReservation: async (
    id: string,
    reason?: string,
  ): Promise<ApiResponse<IReservation>> => {
    return await apiClient.patch<ApiResponse<IReservation>>(`/reservations/${id}/cancel`, { reason });
  },

  updateStatus: async (
    id: string,
    status: string,
    note?: string,
    tableId?: string,
    tableIds?: string[],
  ): Promise<ApiResponse<IReservation>> => {
    return await apiClient.patch<ApiResponse<IReservation>>(`/reservations/${id}/status`, {
      status,
      note,
      tableId,
      tableIds,
    });
  },

  checkInQr: async (reservationCode: string): Promise<ApiResponse<IReservation>> => {
    return await apiClient.post<ApiResponse<IReservation>>('/reservations/check-in-qr', { reservationCode });
  },

  getPreOrders: async (reservationId: string): Promise<ApiResponse<IPreOrderItem[]>> => {
    return await apiClient.get<ApiResponse<IPreOrderItem[]>>(`/reservations/${reservationId}/pre-orders`);
  },

  updatePreOrders: async (
    reservationId: string,
    items: IPreOrderItem[],
  ): Promise<ApiResponse<IPreOrderItem[]>> => {
    return await apiClient.put<ApiResponse<IPreOrderItem[]>>(`/reservations/${reservationId}/pre-orders`, { items });
  },

  getBill: async (id: string): Promise<ApiResponse<IReservationBill>> => {
    return await apiClient.get<ApiResponse<IReservationBill>>(`/reservations/${id}/bill`);
  },

  settleBill: async (
    id: string,
    data: {
      paymentMethod: PaymentProvider;
      note?: string;
      cancelQueuedItems?: boolean;
      confirmUnservedItems?: boolean;
    },
  ): Promise<ApiResponse<IReservationBill | { payUrl?: string; transactionCode?: string }>> => {
    return await apiClient.post<ApiResponse<IReservationBill | { payUrl?: string; transactionCode?: string }>>(`/reservations/${id}/settle`, data);
  },
};
