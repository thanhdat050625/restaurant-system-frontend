import React from 'react';

interface PageLoaderProps {
  label?: string;
  fullScreen?: boolean;
}

export const PageLoader: React.FC<PageLoaderProps> = ({
  label = 'Đang tải trang...',
  fullScreen = true,
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 bg-light dark:bg-dark text-text-secondary dark:text-text-light ${
        fullScreen ? 'min-h-screen' : 'min-h-[320px] w-full'
      }`}
    >
      <progress aria-label={label} className="loading-spinner" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
};

export default PageLoader;
