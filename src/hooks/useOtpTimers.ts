import { useCallback, useEffect, useState } from 'react';

export const OTP_EXPIRES_SECONDS = 5 * 60;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;

export const formatCountdown = (totalSeconds: number): string => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const computeRemaining = (deadlineMs: number | null, nowMs: number): number => {
  if (deadlineMs === null) return 0;
  return Math.max(0, Math.ceil((deadlineMs - nowMs) / 1000));
};

export const useOtpTimers = () => {
  const [expiresAtMs, setExpiresAtMs] = useState<number | null>(null);
  const [resendAtMs, setResendAtMs] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const expiresIn = computeRemaining(expiresAtMs, nowMs);
  const resendCooldown = computeRemaining(resendAtMs, nowMs);

  useEffect(() => {
    if (expiresIn <= 0 && resendCooldown <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [expiresIn, resendCooldown]);

  const startTimers = useCallback(() => {
    const current = Date.now();
    setNowMs(current);
    setExpiresAtMs(current + OTP_EXPIRES_SECONDS * 1000);
    setResendAtMs(current + OTP_RESEND_COOLDOWN_SECONDS * 1000);
  }, []);

  const resetTimers = useCallback(() => {
    setExpiresAtMs(null);
    setResendAtMs(null);
  }, []);

  return {
    expiresIn,
    resendCooldown,
    startTimers,
    resetTimers,
  };
};
