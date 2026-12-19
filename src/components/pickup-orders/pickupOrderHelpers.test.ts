import { describe, it, expect } from 'vitest';
import { AxiosError, AxiosHeaders, InternalAxiosRequestConfig } from 'axios';
import {
  PICKUP_STATUS_CONFIG,
  PICKUP_NEXT_ACTIONS,
  getPickupApiErrorMessage,
  parsePickupVerifyCode,
} from './pickupOrderHelpers';

describe('components/pickup-orders/pickupOrderHelpers', () => {
  it('exposes status labels and valid state transitions', () => {
    expect(PICKUP_STATUS_CONFIG.PENDING.label).toBe('Chờ duyệt');
    expect(PICKUP_STATUS_CONFIG.COMPLETED.label).toBe('Đã giao');
    expect(PICKUP_NEXT_ACTIONS.PENDING?.nextStatus).toBe('CONFIRMED');
    expect(PICKUP_NEXT_ACTIONS.CONFIRMED?.nextStatus).toBe('PREPARING');
    expect(PICKUP_NEXT_ACTIONS.PREPARING?.nextStatus).toBe('READY');
    expect(PICKUP_NEXT_ACTIONS.READY?.nextStatus).toBe('COMPLETED');
    expect(PICKUP_NEXT_ACTIONS.COMPLETED).toBeUndefined();
  });

  it('extracts API message from AxiosError or returns fallback message', () => {
    const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
    const axiosErr = new AxiosError('Bad Request', '400', config, undefined, {
      status: 400,
      statusText: 'Bad Request',
      headers: new AxiosHeaders(),
      config,
      data: { message: 'Đơn đã bị hủy trước đó.' },
    });

    expect(getPickupApiErrorMessage(axiosErr, 'Lỗi mặc định')).toBe('Đơn đã bị hủy trước đó.');
    expect(getPickupApiErrorMessage(new Error('Other'), 'Lỗi mặc định')).toBe('Lỗi mặc định');
  });

  it('parses plain text, quoted, and JSON QR verify codes cleanly', () => {
    expect(parsePickupVerifyCode('  pk-1234  ')).toBe('PK-1234');
    expect(parsePickupVerifyCode('"pk-5678"')).toBe('PK-5678');
    expect(parsePickupVerifyCode('{"code":"  pk-9999 "} ')).toBe('PK-9999');
    expect(parsePickupVerifyCode('{"other":"x"}')).toBe('{"OTHER":"X"}');
  });
});
