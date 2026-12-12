import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  normalizeNotificationPreferences,
  formatNotificationCategoryLabel,
  formatNotificationRelativeTime,
  extractEntityByKey,
  getNotificationVisual,
} from './notificationVisuals';

describe('notificationVisuals', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('normalizeNotificationPreferences', () => {
    it('returns defaults for null or non-object payloads', () => {
      expect(normalizeNotificationPreferences(null)).toEqual(DEFAULT_NOTIFICATION_PREFERENCES);
      expect(normalizeNotificationPreferences('invalid')).toEqual(DEFAULT_NOTIFICATION_PREFERENCES);
    });

    it('unwraps nested data and preserves valid booleans while filling missing keys', () => {
      const normalized = normalizeNotificationPreferences({
        data: {
          inApp: { reservation: false, kitchen: 'yes' },
          email: { pickup: false },
          soundEnabled: false,
        },
      });

      expect(normalized).toEqual({
        inApp: {
          reservation: false,
          pickup: true,
          kitchen: true,
          payment: true,
          security: true,
          account: true,
        },
        email: {
          reservation: true,
          pickup: false,
        },
        soundEnabled: false,
      });
    });
  });

  describe('formatNotificationCategoryLabel', () => {
    it('maps all categories to Vietnamese labels', () => {
      expect(formatNotificationCategoryLabel('RESERVATION')).toBe('Đặt bàn');
      expect(formatNotificationCategoryLabel('PICKUP')).toBe('Đơn mang về');
      expect(formatNotificationCategoryLabel('KITCHEN')).toBe('Bếp & Bàn');
      expect(formatNotificationCategoryLabel('PAYMENT')).toBe('Thanh toán');
      expect(formatNotificationCategoryLabel('SECURITY')).toBe('Bảo mật');
      expect(formatNotificationCategoryLabel('ACCOUNT')).toBe('Tài khoản');
      expect(formatNotificationCategoryLabel('SYSTEM')).toBe('Hệ thống');
    });
  });

  describe('formatNotificationRelativeTime', () => {
    it('returns empty string for empty or invalid date', () => {
      expect(formatNotificationRelativeTime('')).toBe('');
      expect(formatNotificationRelativeTime('not-a-date')).toBe('');
    });

    it('formats seconds, minutes, hours, days, and older dates relative to now', () => {
      vi.useFakeTimers();
      const now = new Date('2026-10-30T12:00:00.000Z');
      vi.setSystemTime(now);

      expect(formatNotificationRelativeTime('2026-10-30T11:59:30.000Z')).toBe('Vừa xong');
      expect(formatNotificationRelativeTime('2026-10-30T11:45:00.000Z')).toBe('15 phút trước');
      expect(formatNotificationRelativeTime('2026-10-30T09:00:00.000Z')).toBe('3 giờ trước');
      expect(formatNotificationRelativeTime('2026-10-28T12:00:00.000Z')).toBe('2 ngày trước');
      expect(formatNotificationRelativeTime('2026-10-10T12:00:00.000Z')).toContain('2026');
    });
  });

  describe('extractEntityByKey', () => {
    interface Entity {
      reservationCode: string;
    }

    it('extracts entity from top-level, data, or nested data.data', () => {
      expect(extractEntityByKey<Entity>({ reservationCode: 'R1' }, 'reservationCode')).toEqual({
        reservationCode: 'R1',
      });
      expect(
        extractEntityByKey<Entity>({ data: { reservationCode: 'R2' } }, 'reservationCode'),
      ).toEqual({ reservationCode: 'R2' });
      expect(
        extractEntityByKey<Entity>({ data: { data: { reservationCode: 'R3' } } }, 'reservationCode'),
      ).toEqual({ reservationCode: 'R3' });
      expect(extractEntityByKey<Entity>({ other: 1 }, 'reservationCode')).toBeNull();
      expect(extractEntityByKey<Entity>(null, 'reservationCode')).toBeNull();
    });
  });

  describe('getNotificationVisual', () => {
    it('returns specific badge text for key notification types and fallback for system alert', () => {
      expect(getNotificationVisual('RESERVATION_CREATED').badgeText).toBe('Đặt bàn mới');
      expect(getNotificationVisual('PICKUP_ORDER_READY').badgeText).toBe('Món đã sẵn sàng');
      expect(getNotificationVisual('AUTH_PASSWORD_CHANGED').badgeText).toBe('Bảo mật tài khoản');
      expect(getNotificationVisual('ADMIN_SYSTEM_ALERT').badgeText).toBe('Thông báo hệ thống');
    });
  });
});
