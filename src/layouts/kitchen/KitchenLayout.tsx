import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import KitchenSidebar from '../../components/Kitchen/KitchenSidebar';
import KitchenTopbar from '../../components/Kitchen/KitchenTopbar';
import { useAuth } from '../../features/auth/AuthContext';
import { useTheme } from '../../hooks/ThemeContext';
import { socketService } from '../../services/socketService';

const KitchenLayout: React.FC = () => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const location = useLocation();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const branchId = user?.branchId ?? user?.branch?.id;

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
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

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
        <KitchenSidebar />
      </div>

      {/* Mobile Drawer Sidebar */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <div className="relative z-10 h-full">
            <KitchenSidebar onCloseMobile={() => setIsMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden">
        <KitchenTopbar onOpenMobileMenu={() => setIsMobileSidebarOpen(true)} />

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default KitchenLayout;
