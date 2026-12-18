import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

const getInitialOfflineState = (): boolean => {
  if (typeof navigator === 'undefined') {
    return false;
  }
  return !navigator.onLine;
};

const OfflineBanner: React.FC = () => {
  const [isOffline, setIsOffline] = useState<boolean>(getInitialOfflineState);

  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => setIsOffline(false);

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (!isOffline) {
    return null;
  }

  return (
    <div
      role="alert"
      className="fixed top-0 left-0 right-0 z-[100] bg-red-600 text-white px-4 py-2.5 shadow-lg border-b border-red-700"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-sm font-medium text-center">
        <WifiOff size={16} aria-hidden="true" className="shrink-0" />
        <span>
          Mất kết nối mạng. Vui lòng kiểm tra đường truyền Internet, ứng dụng sẽ tự khôi phục khi có mạng trở lại.
        </span>
      </div>
    </div>
  );
};

export default OfflineBanner;
