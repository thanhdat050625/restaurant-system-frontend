import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  formatReservationDate,
  getEstimatedEndTime,
  getNonTodayReservationDateLabel,
  getReservationTablesList,
  formatReservationTablesText,
  buildTableQrTarget,
  getReservationDisplayFoodInfo,
} from './reservationUtils';
import type { IReservation } from '../../types/reservation.type';
import type { IInvoice } from '../../types/dine-in.type';

const createReservation = (overrides: Partial<IReservation> = {}): IReservation => ({
  id: 'res-1',
  reservationCode: 'RES-001',
  branchId: 'branch-1',
  customerName: 'Nguyen Van A',
  customerPhone: '0901234567',
  guestCount: 4,
  reservationDate: '2026-10-30',
  reservationTime: '18:30',
  slotDurationMinutes: 90,
  status: 'CONFIRMED',
  createdAt: '2026-10-29T10:00:00.000Z',
  updatedAt: '2026-10-29T10:00:00.000Z',
  ...overrides,
});

const createInvoice = (overrides: Partial<IInvoice> = {}): IInvoice => ({
  id: 'inv-1',
  invoiceCode: 'INV-001',
  branchId: 'branch-1',
  tableId: 'table-1',
  customerName: 'Nguyen Van A',
  guestCount: 4,
  subtotal: 300000,
  discountAmount: 0,
  finalAmount: 300000,
  status: 'OPEN',
  openedAt: '2026-10-30T18:30:00.000Z',
  createdAt: '2026-10-30T18:30:00.000Z',
  updatedAt: '2026-10-30T18:30:00.000Z',
  ...overrides,
});

describe('reservationUtils', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('formatReservationDate', () => {
    it('returns empty string for empty input', () => {
      expect(formatReservationDate('')).toBe('');
    });

    it('formats YYYY-MM-DD into capitalized Vietnamese weekday and date', () => {
      const formatted = formatReservationDate('2026-10-30');
      expect(formatted).toContain('30/10/2026');
      expect(formatted.charAt(0)).toBe(formatted.charAt(0).toUpperCase());
    });
  });

  describe('getEstimatedEndTime', () => {
    it('returns explicit estimatedEndTime when valid HH:mm', () => {
      expect(getEstimatedEndTime('18:00', 90, '20:15')).toBe('20:15');
    });

    it('ignores invalid estimatedEndTime and calculates from reservationTime', () => {
      expect(getEstimatedEndTime('18:00', 90, 'invalid')).toBe('19:30');
    });

    it('defaults slotDurationMinutes to 90 when null, undefined, or non-positive', () => {
      expect(getEstimatedEndTime('18:00', null)).toBe('19:30');
      expect(getEstimatedEndTime('18:00', undefined)).toBe('19:30');
      expect(getEstimatedEndTime('18:00', 0)).toBe('19:30');
      expect(getEstimatedEndTime('18:00', -30)).toBe('19:30');
    });

    it('uses custom duration and wraps past midnight', () => {
      expect(getEstimatedEndTime('11:15', 120)).toBe('13:15');
      expect(getEstimatedEndTime('23:00', 90)).toBe('00:30');
    });

    it('returns --:-- when reservationTime is missing or malformed', () => {
      expect(getEstimatedEndTime(null)).toBe('--:--');
      expect(getEstimatedEndTime('')).toBe('--:--');
      expect(getEstimatedEndTime('1800')).toBe('--:--');
      expect(getEstimatedEndTime('aa:bb')).toBe('--:--');
    });
  });

  describe('getNonTodayReservationDateLabel', () => {
    it('returns null for empty or invalid dates', () => {
      expect(getNonTodayReservationDateLabel(null)).toBeNull();
      expect(getNonTodayReservationDateLabel('')).toBeNull();
      expect(getNonTodayReservationDateLabel('30-10-2026')).toBeNull();
    });

    it('returns null when reservationDate matches today in local time', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 9, 30, 12, 0, 0));
      expect(getNonTodayReservationDateLabel('2026-10-30')).toBeNull();
      expect(getNonTodayReservationDateLabel('2026-10-30T18:00:00.000Z')).toBeNull();
    });

    it('returns DD/MM when reservationDate is not today', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 9, 30, 12, 0, 0));
      expect(getNonTodayReservationDateLabel('2026-11-05')).toBe('05/11');
    });
  });

  describe('getReservationTablesList & formatReservationTablesText', () => {
    it('returns empty list and null text when no reservation or no tables', () => {
      expect(getReservationTablesList(null)).toEqual([]);
      expect(formatReservationTablesText(null)).toBeNull();
      expect(formatReservationTablesText(createReservation())).toBeNull();
    });

    it('prefers reservationTables pivot over legacy single table', () => {
      const reservation = createReservation({
        table: { id: 'legacy-1', tableNumber: 'L1', floor: 1 },
        reservationTables: [
          {
            id: 'rt-1',
            tableId: 't-1',
            table: { id: 't-1', tableNumber: 'A1', floor: 1 },
          },
          {
            id: 'rt-2',
            tableId: 't-2',
            table: { id: 't-2', tableNumber: 'A2', floor: 2 },
          },
        ],
      });

      expect(getReservationTablesList(reservation)).toEqual([
        { id: 't-1', tableNumber: 'A1', floor: 1 },
        { id: 't-2', tableNumber: 'A2', floor: 2 },
      ]);
      expect(formatReservationTablesText(reservation)).toBe('Bàn A1 (T1), A2 (T2)');
    });

    it('falls back to legacy table and formats single table label', () => {
      const reservation = createReservation({
        table: { id: 't-9', tableNumber: 'VIP-1', floor: 3 },
      });

      expect(getReservationTablesList(reservation)).toEqual([
        { id: 't-9', tableNumber: 'VIP-1', floor: 3 },
      ]);
      expect(formatReservationTablesText(reservation)).toBe('Bàn VIP-1 · Tầng 3');
    });
  });

  describe('buildTableQrTarget', () => {
    it('returns null when reservation has no table id', () => {
      expect(buildTableQrTarget(null)).toBeNull();
      expect(buildTableQrTarget(createReservation({ table: null }))).toBeNull();
    });

    it('maps table, branch, and tableType metadata when present', () => {
      const reservation = createReservation({
        table: { id: 't-1', tableNumber: 'B12', floor: 2 },
        branch: { id: 'br-1', name: 'Chi nhánh Q1', phone: '0900000000' },
        tableType: { id: 'tt-1', name: 'VIP', capacity: 6 },
      });

      expect(buildTableQrTarget(reservation)).toEqual({
        id: 't-1',
        tableNumber: 'B12',
        floor: 2,
        branch: { id: 'br-1', name: 'Chi nhánh Q1' },
        tableType: { id: 'tt-1', name: 'VIP', capacity: 6 },
      });
    });

    it('sets branch and tableType to null when omitted', () => {
      const reservation = createReservation({
        table: { id: 't-1', tableNumber: 'B12', floor: 1 },
      });

      expect(buildTableQrTarget(reservation)).toEqual({
        id: 't-1',
        tableNumber: 'B12',
        floor: 1,
        branch: null,
        tableType: null,
      });
    });
  });

  describe('getReservationDisplayFoodInfo', () => {
    it('prioritizes dine-in invoice batches and excludes CANCELLED items', () => {
      const invoice = createInvoice({
        finalAmount: '450000',
        batches: [
          {
            id: 'batch-1',
            batchNumber: 1,
            invoiceId: 'inv-1',
            branchId: 'branch-1',
            tableId: 'table-1',
            orderedByRole: 'USER',
            createdAt: '2026-10-30T18:35:00.000Z',
            updatedAt: '2026-10-30T18:35:00.000Z',
            items: [
              {
                id: 'item-1',
                batchId: 'batch-1',
                menuItemId: 'm-1',
                quantity: 2,
                unitPrice: 150000,
                subtotal: 300000,
                status: 'SERVED',
                createdAt: '2026-10-30T18:35:00.000Z',
                updatedAt: '2026-10-30T18:35:00.000Z',
                menuItem: { id: 'm-1', name: 'Lẩu Thái' },
              },
              {
                id: 'item-2',
                batchId: 'batch-1',
                menuItemId: 'm-2',
                quantity: 1,
                unitPrice: 100000,
                subtotal: 100000,
                status: 'CANCELLED',
                createdAt: '2026-10-30T18:35:00.000Z',
                updatedAt: '2026-10-30T18:35:00.000Z',
                menuItem: { id: 'm-2', name: 'Món hủy' },
              },
            ],
          },
          {
            id: 'batch-2',
            batchNumber: 2,
            invoiceId: 'inv-1',
            branchId: 'branch-1',
            tableId: 'table-1',
            orderedByRole: 'STAFF',
            createdAt: '2026-10-30T18:45:00.000Z',
            updatedAt: '2026-10-30T18:45:00.000Z',
            items: [
              {
                id: 'item-3',
                batchId: 'batch-2',
                menuItemId: 'm-3',
                quantity: 3,
                unitPrice: 50000,
                subtotal: 150000,
                status: 'QUEUED',
                createdAt: '2026-10-30T18:45:00.000Z',
                updatedAt: '2026-10-30T18:45:00.000Z',
                menuItem: { id: 'm-3', name: 'Nước ngọt' },
              },
            ],
          },
        ],
      });

      const reservation = createReservation({
        status: 'SEATED',
        invoices: [invoice],
        orders: [
          {
            id: 'ord-1',
            menuItemId: 'm-9',
            quantity: 1,
            unitPrice: 50000,
            menuItem: { id: 'm-9', name: 'Đặt trước' },
          },
        ],
      });

      expect(getReservationDisplayFoodInfo(reservation)).toEqual({
        isDineInInvoice: true,
        invoice,
        itemCount: 5,
        totalAmount: 450000,
        summaryText: 'Lẩu Thái x2, Nước ngọt x3',
      });
    });

    it('aggregates pre-orders when no active invoice batches exist and status is not SEATED', () => {
      const reservation = createReservation({
        status: 'CONFIRMED',
        orders: [
          {
            id: 'ord-1',
            menuItemId: 'm-1',
            quantity: 2,
            unitPrice: 80000,
            menuItem: { id: 'm-1', name: 'Bò lúc lắc' },
          },
          {
            id: 'ord-2',
            menuItemId: 'm-2',
            quantity: 3,
            unitPrice: 20000,
          },
        ],
      });

      expect(getReservationDisplayFoodInfo(reservation)).toEqual({
        isDineInInvoice: false,
        invoice: null,
        itemCount: 5,
        totalAmount: 220000,
        summaryText: 'Bò lúc lắc x2, Món x3',
      });
    });

    it('returns zeros and empty summary when no orders or invoice exist', () => {
      const info = getReservationDisplayFoodInfo(createReservation());
      expect(info).toEqual({
        isDineInInvoice: false,
        invoice: null,
        itemCount: 0,
        totalAmount: 0,
        summaryText: '',
      });
    });
  });
});
