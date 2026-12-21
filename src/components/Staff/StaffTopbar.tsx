import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { branchService } from '../../services/admin/branchService';
import { Building2, Menu } from 'lucide-react';
import NotificationBell from '../common/NotificationBell';

interface StaffTopbarProps {
  onOpenMobileMenu?: () => void;
}

const StaffTopbar: React.FC<StaffTopbarProps> = ({ onOpenMobileMenu }) => {
  const location = useLocation();
  const { user } = useAuth();

  const initialBranchName = user?.branch?.name ?? user?.branchName ?? '';
  const [branchName, setBranchName] = useState<string>(initialBranchName);

  const branchId = user?.branchId ?? user?.branch?.id ?? '';

  useEffect(() => {
    if (user?.branch?.name) {
      setBranchName(user.branch.name);
      return;
    }

    if (!branchId) return;

    let active = true;
    branchService
      .getBranchById(branchId)
      .then((res) => {
        if (active && res?.data?.name) {
          setBranchName(res.data.name);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user?.branch?.name, branchId]);

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/staff':
      case '/staff/menu':
        return 'Quản lý Menu Chi nhánh';
      case '/staff/operating-hours':
        return 'Quản lý Giờ & Sức chứa';
      case '/staff/reservations':
        return 'Quản lý Đặt bàn';
      case '/staff/table-turnover':
        return 'Vận hành Bàn tại quán';
      case '/staff/pickup-orders':
        return 'Đơn Đặt Món Mang Về';
      case '/kitchen':
        return 'Màn hình Bếp';
      default:
        return 'Staff Portal';
    }
  };

  let displayName = 'Chưa gán chi nhánh';
  if (branchName) {
    displayName = branchName;
  } else if (branchId) {
    displayName = 'Đang tải cơ sở...';
  }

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

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <NotificationBell variant="staff" />

        <div className="hidden sm:flex items-center gap-2.5 px-3.5 py-1.5 bg-orange-50/80 dark:bg-orange-950/30 border border-orange-200/80 dark:border-orange-900/50 rounded-xl shadow-2xs max-w-[300px] lg:max-w-[400px] xl:max-w-none">
          <Building2 size={16} className="text-primary shrink-0" />
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400 leading-tight">
              Cơ Sở Làm Việc
            </span>
            <span
              className="text-xs sm:text-sm font-bold text-gray-900 dark:text-gray-100 leading-tight break-words"
              title={displayName}
            >
              {displayName}
            </span>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-900/50 rounded-xl text-sm font-semibold">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Trong ca trực</span>
        </div>
      </div>
    </header>
  );
};

export default StaffTopbar;
