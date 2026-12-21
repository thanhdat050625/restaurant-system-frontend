import React from 'react';
import momoLogo from '../../assets/payments/momo-logo.svg';
import sepayLogo from '../../assets/payments/sepay-logo.svg';

interface PaymentProviderLogoProps {
  provider: 'MOMO' | 'SEPAY';
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'w-5 h-5 rounded',
  sm: 'w-6 h-6 rounded-md',
  md: 'w-10 h-10 rounded-xl',
};

export const PaymentProviderLogo: React.FC<PaymentProviderLogoProps> = ({
  provider,
  size = 'sm',
  className = '',
}) => {
  const src = provider === 'MOMO' ? momoLogo : sepayLogo;
  const alt = provider === 'MOMO' ? 'MoMo' : 'SePay';
  const surfaceClass =
    provider === 'SEPAY'
      ? 'bg-white border border-gray-200/80 dark:border-white/10 p-0.5'
      : '';

  return (
    <img
      src={src}
      alt={alt}
      className={`${SIZE_CLASSES[size]} object-contain shrink-0 ${surfaceClass} ${className}`.trim()}
    />
  );
};
