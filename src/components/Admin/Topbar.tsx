import React from 'react';
import { useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import NotificationBell from '../common/NotificationBell';

interface TopbarProps {
  onOpenMobileMenu?: () => void;
}

const Topbar: React.FC<TopbarProps> = ({ onOpenMobileMenu }) => {
  const location = useLocation();

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/admin':
        return 'Dashboard';
      case '/admin/branches':
        return 'Quản lý Chi nhánh';
      case '/admin/staff':
        return 'Quản lý Nhân viên';
      case '/admin/table-types':
        return 'Quản lý Loại bàn';
      case '/admin/tables':
        return 'Quản lý Bàn';
      case '/admin/menu-categories':
        return 'Quản lý Danh mục Món';
      case '/admin/menu-items':
        return 'Quản lý Món ăn';
      case '/admin/branch-menu':
        return 'Quản lý Menu Chi nhánh';
      case '/admin/pickup-orders':
        return 'Quản lý Đơn Mang Về';
      case '/admin/operating-hours':
        return 'Quản lý Giờ & Sức chứa';
      case '/admin/reviews':
        return 'Quản lý Đánh giá Khách hàng';
      case '/kitchen':
        return 'Màn hình Bếp';
      default:
        return 'Admin Portal';
    }
  };

  return (
    <header className="h-16 shrink-0 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between gap-3 px-4 sm:px-6 shadow-sm transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Mở menu điều hướng"
            className="lg:hidden p-2 -ml-2 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Menu size={20} />
          </button>
        )}
        <h2 className="text-base sm:text-xl font-semibold text-gray-800 dark:text-white truncate">
          {getPageTitle()}
        </h2>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <NotificationBell variant="staff" />
      </div>
    </header>
  );
};

export default Topbar;
