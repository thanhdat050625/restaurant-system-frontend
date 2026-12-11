import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../../components/Admin/Sidebar';
import Topbar from '../../components/Admin/Topbar';
import { useTheme } from '../../hooks/ThemeContext';

const AdminLayout: React.FC = () => {
  const { isDark } = useTheme();
  const location = useLocation();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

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

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-slate-950 overflow-hidden font-body transition-colors">
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex h-full shrink-0">
        <Sidebar />
      </div>

      {/* Mobile Drawer Sidebar */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <div className="relative z-10 h-full">
            <Sidebar onCloseMobile={() => setIsMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden">
        <Topbar onOpenMobileMenu={() => setIsMobileSidebarOpen(true)} />

        <main className={isKitchenRoute ? 'flex-1 overflow-y-auto' : 'flex-1 overflow-y-auto p-4 sm:p-6'}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
