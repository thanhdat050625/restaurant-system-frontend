import React from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { useSocketConnectionStatus } from '../../hooks/useSocketConnectionStatus';

interface RealtimeStatusBannerProps {
  message?: string;
  onRefresh?: () => void;
  className?: string;
}

const DEFAULT_DISCONNECTED_MESSAGE =
  'Mất kết nối thời gian thực với máy chủ. Dữ liệu mới sẽ không tự động cập nhật — hệ thống đang thử kết nối lại.';

const RealtimeStatusBanner: React.FC<RealtimeStatusBannerProps> = ({
  message = DEFAULT_DISCONNECTED_MESSAGE,
  onRefresh,
  className = '',
}) => {
  const status = useSocketConnectionStatus();

  if (status !== 'disconnected') {
    return null;
  }

  return (
    <div
      role="alert"
      className={`bg-amber-50 dark:bg-amber-950/50 border-b border-amber-300 dark:border-amber-800 px-4 py-2.5 text-amber-900 dark:text-amber-200 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-2 font-medium">
          <WifiOff size={16} aria-hidden="true" className="text-amber-600 dark:text-amber-400 shrink-0" />
          <span>{message}</span>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>Làm mới thủ công</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default RealtimeStatusBanner;
