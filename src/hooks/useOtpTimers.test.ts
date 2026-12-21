import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  OTP_EXPIRES_SECONDS,
  OTP_RESEND_COOLDOWN_SECONDS,
  formatCountdown,
  useOtpTimers,
} from './useOtpTimers';

describe('useOtpTimers', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('formats seconds as mm:ss', () => {
    expect(formatCountdown(300)).toBe('05:00');
    expect(formatCountdown(65)).toBe('01:05');
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatCountdown(-5)).toBe('00:00');
  });

  it('counts down expiry and resend cooldown accurately and resets', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-21T14:00:00.000Z'));

    const { result } = renderHook(() => useOtpTimers());
    expect(result.current.expiresIn).toBe(0);
    expect(result.current.resendCooldown).toBe(0);

    act(() => {
      result.current.startTimers();
    });
    expect(result.current.expiresIn).toBe(OTP_EXPIRES_SECONDS);
    expect(result.current.resendCooldown).toBe(OTP_RESEND_COOLDOWN_SECONDS);

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.expiresIn).toBe(OTP_EXPIRES_SECONDS - 60);
    expect(result.current.resendCooldown).toBe(0);

    act(() => {
      result.current.resetTimers();
    });
    expect(result.current.expiresIn).toBe(0);
    expect(result.current.resendCooldown).toBe(0);
  });
});
