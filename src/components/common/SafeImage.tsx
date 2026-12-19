import React, { useState } from 'react';

export type SafeImageFallbackType = 'dish' | 'category' | 'branch' | 'avatar' | 'qr' | 'cover';

const createSvgDataUri = (svgContent: string): string =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgContent)}`;

const DATA_URI_FALLBACKS: Record<SafeImageFallbackType, string> = {
  dish: createSvgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180" fill="none"><rect width="240" height="180" fill="#FFF4ED"/><circle cx="120" cy="90" r="42" stroke="#FF6B35" stroke-width="4" fill="#FFFFFF"/><circle cx="120" cy="90" r="24" stroke="#FF6B35" stroke-width="2.5" stroke-dasharray="4 4"/></svg>`,
  ),
  category: createSvgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180" fill="none"><rect width="240" height="180" fill="#F8FAFC"/><rect x="76" y="54" width="88" height="72" rx="12" stroke="#94A3B8" stroke-width="4" fill="#FFFFFF"/><circle cx="104" cy="82" r="8" fill="#CBD5E1"/><path d="M84 116l22-20 18 16 14-12 18 16H84z" fill="#CBD5E1"/></svg>`,
  ),
  branch: createSvgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180" fill="none"><rect width="240" height="180" fill="#F1F5F9"/><path d="M56 138V74l64-32 64 32v64H56z" fill="#FFFFFF" stroke="#64748B" stroke-width="4"/><rect x="104" y="102" width="32" height="36" fill="#CBD5E1"/></svg>`,
  ),
  avatar: createSvgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none"><rect width="120" height="120" fill="#FFEDE5"/><circle cx="60" cy="44" r="20" fill="#FF6B35"/><path d="M26 102c0-18.778 15.222-34 34-34s34 15.222 34 34" fill="#FF6B35" fill-opacity="0.85"/></svg>`,
  ),
  qr: createSvgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" fill="none"><rect width="160" height="160" fill="#F8FAFC"/><rect x="28" y="28" width="36" height="36" rx="4" stroke="#64748B" stroke-width="4"/><rect x="96" y="28" width="36" height="36" rx="4" stroke="#64748B" stroke-width="4"/><rect x="28" y="96" width="36" height="36" rx="4" stroke="#64748B" stroke-width="4"/><path d="M96 96h16v16H96zM116 116h16v16h-16z" fill="#64748B"/></svg>`,
  ),
  cover: createSvgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" fill="none"><rect width="400" height="240" fill="#1E293B"/></svg>`,
  ),
};

export interface SafeImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  fallbackType?: SafeImageFallbackType;
  fallbackSrc?: string | null;
  fallbackNode?: React.ReactNode;
  hideOnError?: boolean;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  fallbackType = 'dish',
  fallbackSrc,
  fallbackNode,
  hideOnError = false,
  onError,
  ...imgProps
}) => {
  const [failedPrimarySrc, setFailedPrimarySrc] = useState<string | null>(null);
  const [failedSecondarySrc, setFailedSecondarySrc] = useState<string | null>(null);

  const normalizedSrc = typeof src === 'string' && src.trim().length > 0 ? src.trim() : '';
  const primaryFailed = !normalizedSrc || failedPrimarySrc === normalizedSrc;

  if (primaryFailed) {
    if (hideOnError) {
      return null;
    }
    if (fallbackNode) {
      return <>{fallbackNode}</>;
    }
  }

  const resolvedFallback = typeof fallbackSrc === 'string' && fallbackSrc.trim().length > 0
    ? fallbackSrc.trim()
    : DATA_URI_FALLBACKS[fallbackType];

  const usingSecondary = primaryFailed && resolvedFallback !== DATA_URI_FALLBACKS[fallbackType];
  const secondaryFailed = usingSecondary && failedSecondarySrc === resolvedFallback;

  let activeSrc = resolvedFallback;
  if (!primaryFailed) {
    activeSrc = normalizedSrc;
  } else if (secondaryFailed) {
    activeSrc = DATA_URI_FALLBACKS[fallbackType];
  }

  const handleError = (event: React.SyntheticEvent<HTMLImageElement, Event>) => {
    onError?.(event);
    if (!primaryFailed && normalizedSrc) {
      setFailedPrimarySrc(normalizedSrc);
      return;
    }
    if (usingSecondary) {
      setFailedSecondarySrc(resolvedFallback);
    }
  };

  return (
    <img
      {...imgProps}
      src={activeSrc}
      alt={alt}
      onError={handleError}
    />
  );
};

export default SafeImage;
