import React from 'react';
import { Clock } from 'lucide-react';
import { formatCountdown } from '../../hooks/useOtpTimers';

interface OtpExpiryNoticeProps {
  expiresIn: number;
  expiredText: string;
  className?: string;
}

const getCountdownColorClass = (expiresIn: number): string => {
  if (expiresIn === 0) return 'text-error';
  if (expiresIn <= 60) return 'text-amber-600 dark:text-amber-400';
  return 'text-text-secondary dark:text-text-light';
};

export const OtpExpiryNotice: React.FC<OtpExpiryNoticeProps> = ({
  expiresIn,
  expiredText,
  className = '',
}) => (
  <p
    className={`text-xs font-medium inline-flex items-center gap-1.5 ${getCountdownColorClass(expiresIn)} ${className}`}
  >
    <Clock size={13} />
    {expiresIn > 0 ? (
      <span>
        Mã OTP hết hạn sau <strong className="font-mono">{formatCountdown(expiresIn)}</strong>
      </span>
    ) : (
      <span>{expiredText}</span>
    )}
  </p>
);
