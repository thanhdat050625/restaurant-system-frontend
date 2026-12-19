import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { branchService } from '../../services/admin/branchService';
import ConfirmModal from '../ui/ConfirmModal';
import SafeImage from '../common/SafeImage';
import {
  ChefHat,
  LogOut,
  ExternalLink,
  Building2,
  X,
} from 'lucide-react';

interface KitchenSidebarProps {
  onCloseMobile?: () => void;
}

const KitchenSidebar: React.FC<KitchenSidebarProps> = ({ onCloseMobile }) => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const initialBranchName = user?.branch?.name ?? user?.branchName ?? '';
  const [branchName, setBranchName] = useState<string>(initialBranchName);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState<boolean>(false);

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

  const handleConfirmLogout = async () => {
    setShowLogoutConfirm(false);
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Màn hình Bếp', path: '/kitchen', icon: <ChefHat size={18} /> },
  ];

  let displayName = 'Chưa gán chi nhánh';
  if (branchName) {
    displayName = branchName;
  } else if (branchId) {
    displayName = 'Đang tải cơ sở...';
  }
  const kitchenUserName = user?.fullName ? user.fullName : 'Nhân sự bếp';
  const rawAvatar = user?.avatar ?? user?.avatarUrl;
  const fallbackKitchenAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(kitchenUserName)}&background=FF6B35&color=fff&bold=true`;

  return (
    <>
      <aside className="w-64 bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-slate-800 flex flex-col h-full shadow-sm transition-colors">
        {/* Brand Header */}
        <div className="h-16 shrink-0 flex items-center justify-between px-6 border-b border-gray-200 dark:border-slate-800">
          <div>
            <h1 className="text-xl font-bold text-primary leading-tight">FoodHub Kitchen</h1>
            <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Cổng nhà bếp</span>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Đóng menu điều hướng"
              className="lg:hidden p-1.5 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Branch Badge Card */}
        <div className="p-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/60">
          <div className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <Building2 size={16} />
            </div>
            <div className="min-w-0">
              <p className="text-xs uppercase font-bold text-gray-500 dark:text-slate-400 tracking-wider">Chi nhánh làm việc</p>
              <p className="text-sm font-bold text-gray-800 dark:text-white truncate" title={displayName}>
                {displayName}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="p-4 flex-1 overflow-y-auto min-h-0 custom-scrollbar">
          <div className="mb-4 px-2">
            <p className="text-xs text-gray-500 dark:text-slate-400 uppercase tracking-wider font-semibold">Tác vụ nhà bếp</p>
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-all ${
                    isActive
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white'
                  }`
                }
              >
                <span>{item.icon}</span>
                <span>{item.name}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Kitchen profile & Logout */}
        <div className="p-4 border-t border-gray-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-3 px-2 py-2 mb-2">
            <SafeImage
              src={rawAvatar}
              fallbackSrc={fallbackKitchenAvatar}
              fallbackType="avatar"
              alt={kitchenUserName}
              className="w-8 h-8 rounded-full object-cover border border-gray-200 dark:border-slate-700 shadow-inner"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-800 dark:text-white truncate">{kitchenUserName}</p>
              <p className="text-xs text-gray-500 dark:text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>

          <div className="space-y-1">
            <Link
              to="/"
              target="_blank"
              className="flex items-center justify-between w-full px-3 py-2 text-sm text-gray-600 dark:text-gray-300 hover:text-primary dark:hover:text-primary-light hover:bg-gray-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              <span className="flex items-center gap-2">
                <ExternalLink size={16} />
                Xem trang khách
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors font-medium cursor-pointer"
            >
              <LogOut size={16} />
              Đăng xuất
            </button>
          </div>
        </div>
      </aside>

      <ConfirmModal
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={handleConfirmLogout}
        title="Đăng xuất khỏi màn hình Bếp?"
        message="Bạn có chắc chắn muốn đăng xuất tài khoản khỏi thiết bị bếp này?"
        confirmText="Đăng xuất"
        cancelText="Ở lại"
        type="warning"
      />
    </>
  );
};

export default KitchenSidebar;
