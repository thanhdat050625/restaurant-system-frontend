import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import StaffSidebar from '../../components/Staff/StaffSidebar';
import StaffTopbar from '../../components/Staff/StaffTopbar';
import RealtimeStatusBanner from '../../components/common/RealtimeStatusBanner';
import { useAuth } from '../../features/auth/AuthContext';
import { useTheme } from '../../hooks/ThemeContext';
import { socketService } from '../../services/socketService';

const StaffLayout: React.FC = () => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const location = useLocation();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const branchId = user?.branchId ?? user?.branch?.id;
  const isKitchenRoute = location.pathname.startsWith('/kitchen');

  useEffect(() => {
    setIsMobileSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMobileSidebarOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileSidebarOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileSidebarOpen]);

  useEffect(() => {
    if (isKitchenRoute) {
      document.documentElement.classList.toggle('dark', isDark);
    } else {
      document.documentElement.classList.remove('dark');
    }

    return () => {
      document.documentElement.classList.toggle(
        'dark',
        localStorage.getItem('foodhub-theme') === 'dark',
      );
    };
  }, [isKitchenRoute, isDark]);

  // Duy trì kết nối socket theo chi nhánh trên toàn Staff Portal và Bếp
  useEffect(() => {
    if (!branchId) return;

    socketService.connect(user?.id);
    socketService.joinBranch(branchId);

    return () => {
      socketService.leaveBranch(branchId);
    };
  }, [user?.id, branchId]);

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-slate-950 overflow-hidden font-body transition-colors">
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex h-full shrink-0">
        <StaffSidebar />
      </div>

      {/* Mobile Drawer Sidebar */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <div className="relative z-10 h-full">
            <StaffSidebar onCloseMobile={() => setIsMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden">
        <StaffTopbar onOpenMobileMenu={() => setIsMobileSidebarOpen(true)} />
        {!isKitchenRoute && <RealtimeStatusBanner />}

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default StaffLayout;
