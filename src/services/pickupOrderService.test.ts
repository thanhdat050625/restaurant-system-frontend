import { describe, it, expect, vi, beforeEach } from 'vitest';
import { extractPickupOrdersPage, pickupOrderService } from './pickupOrderService';
import apiClient from './api';
import type { IPickupOrder } from '../types/pickup-order.type';
import type { PaginationMeta } from '../types/api-response.type';

vi.mock('./api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

const mockedApi = vi.mocked(apiClient);

const sampleOrder: IPickupOrder = {
  id: 'po-1',
  orderCode: 'PK-001',
  branchId: 'br-1',
  customerName: 'Nguyen Van A',
  customerPhone: '0901234567',
  pickupDate: '2026-10-30',
  pickupTime: '12:30',
  totalAmount: 120000,
  status: 'PENDING',
  createdAt: '2026-10-30T05:00:00.000Z',
  updatedAt: '2026-10-30T05:00:00.000Z',
};

const sampleMeta: PaginationMeta = {
  totalItems: 1,
  page: 1,
  limit: 10,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
};

describe('pickupOrderService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('extractPickupOrdersPage', () => {
    it('returns items and top-level meta when data is an array', () => {
      expect(
        extractPickupOrdersPage({
          success: true,
          message: 'OK',
          data: [sampleOrder],
          meta: sampleMeta,
        }),
      ).toEqual({ items: [sampleOrder], meta: sampleMeta });
    });

    it('extracts nested items and meta when data is { items, meta }', () => {
      expect(
        extractPickupOrdersPage({
          success: true,
          message: 'OK',
          data: { items: [sampleOrder], meta: sampleMeta },
        }),
      ).toEqual({ items: [sampleOrder], meta: sampleMeta });
    });

    it('returns empty items safely for null or undefined response', () => {
      expect(extractPickupOrdersPage(null)).toEqual({ items: [], meta: null });
      expect(extractPickupOrdersPage(undefined)).toEqual({ items: [], meta: null });
    });
  });

  describe('API endpoint calls', () => {
    it('calls expected URLs and payloads for pickup order operations', async () => {
      mockedApi.get.mockResolvedValue({ success: true, message: 'OK', data: [] });
      mockedApi.post.mockResolvedValue({ success: true, message: 'OK', data: sampleOrder });
      mockedApi.patch.mockResolvedValue({ success: true, message: 'OK', data: sampleOrder });

      await pickupOrderService.getPickupOrders({ page: 2, status: 'READY' });
      expect(mockedApi.get).toHaveBeenCalledWith('/pickup-orders', {
        params: { page: 2, status: 'READY' },
      });

      await pickupOrderService.cancelPickupOrder('po-1', 'Đổi ý');
      expect(mockedApi.patch).toHaveBeenCalledWith('/pickup-orders/po-1/cancel', {
        reason: 'Đổi ý',
      });

      await pickupOrderService.verifyPickupCode('PK-001');
      expect(mockedApi.post).toHaveBeenCalledWith('/pickup-orders/verify-code', {
        orderCode: 'PK-001',
      });
    });
  });
});
