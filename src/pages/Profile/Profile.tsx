import React, { useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import {
  User,
  LogOut,
  Calendar,
  ChevronRight,
  PlusCircle,
  ShoppingBag,
  Bell,
  ShieldCheck,
  Building2,
  Camera,
  type LucideIcon,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import PageWrapper from '../../layouts/PageWrapper';
import ConfirmModal from '../../components/ui/ConfirmModal';
import SafeImage from '../../components/common/SafeImage';
import { useAuth } from '../../features/auth/AuthContext';
import NotificationSettingsPanel from '../../features/notifications/NotificationSettingsPanel';
import { ProfileEditModal } from './ProfileEditModal';
import { ProfileInfoTab } from './ProfileInfoTab';
import { ProfileReservationsTab } from './ProfileReservationsTab';
import { ProfilePickupOrdersTab } from './ProfilePickupOrdersTab';
import {
  buildFallbackAvatar,
  formatRoleLabel,
  getDisplayName,
  getRawUserAvatar,
} from './profileUtils';

type ProfileTabId = 'info' | 'reservations' | 'pickup-orders' | 'notifications';

interface ProfileTab {
  id: ProfileTabId;
  label: string;
  icon: LucideIcon;
}

const TABS: ProfileTab[] = [
  { id: 'info', label: 'Thông tin cá nhân', icon: User },
  { id: 'reservations', label: 'Lịch sử đặt bàn', icon: Calendar },
  { id: 'pickup-orders', label: 'Đơn đặt mang về', icon: ShoppingBag },
  { id: 'notifications', label: 'Cài đặt thông báo', icon: Bell },
];

const isProfileTabId = (value: string | null): value is ProfileTabId =>
  TABS.some((t) => t.id === value);

const Profile: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const tabParam = searchParams.get('tab');
  const activeTab: ProfileTabId = isProfileTabId(tabParam) ? tabParam : 'info';
  const setActiveTab = (id: ProfileTabId) =>
    setSearchParams(id === 'info' ? {} : { tab: id }, { replace: true });

  const displayName = getDisplayName(user);
  const rawAvatar = getRawUserAvatar(user);
  const fallbackAvatar = buildFallbackAvatar(displayName);

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setShowLogoutConfirm(false);
      navigate('/');
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <PageWrapper>
      <section className="pt-24 sm:pt-28 pb-16 sm:pb-20 bg-light dark:bg-dark min-h-screen">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative bg-gradient-to-r from-primary via-primary-dark to-accent rounded-3xl p-6 sm:p-8 mb-6 sm:mb-8 overflow-hidden shadow-lg"
          >
            <div className="absolute -top-10 -right-10 w-52 h-52 bg-white/10 rounded-full pointer-events-none" />
            <div className="absolute -bottom-6 right-32 w-28 h-28 bg-white/5 rounded-full pointer-events-none" />

            <div className="relative flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6">
              <div className="flex items-center gap-4 sm:gap-6 flex-1 min-w-0">
                <div className="relative shrink-0">
                  <SafeImage
                    src={rawAvatar}
                    fallbackSrc={fallbackAvatar}
                    fallbackType="avatar"
                    alt={displayName}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover ring-4 ring-white/30 shadow-xl bg-white/20"
                  />
                  <span
                    className={`absolute -bottom-1 -right-1 w-4 h-4 border-2 border-white rounded-full ${
                      user?.isActive === false ? 'bg-error' : 'bg-success'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(true)}
                    aria-label="Đổi ảnh đại diện"
                    title="Đổi ảnh đại diện"
                    className="absolute -top-1.5 -right-1.5 w-8 h-8 rounded-full bg-white text-primary shadow-md border border-white/70 hover:bg-orange-50 flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
                  >
                    <Camera size={15} aria-hidden="true" />
                  </button>
                </div>

                <div className="flex-1 min-w-0">
                  <h1 className="text-xl sm:text-2xl font-bold text-white font-[family-name:var(--font-heading)] truncate">
                    {displayName}
                  </h1>
                  {user?.email && (
                    <p className="text-white/85 text-xs sm:text-sm mt-0.5 truncate">{user.email}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 mt-2.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-xs text-white text-xs font-semibold">
                      <ShieldCheck size={13} aria-hidden="true" />
                      {formatRoleLabel(user?.role)}
                    </span>
                    {user?.branch?.name && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/20 backdrop-blur-xs text-white text-xs font-medium">
                        <Building2 size={13} aria-hidden="true" />
                        {user.branch.name}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <Link
                to="/reservation"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-xl text-white text-sm font-semibold transition-all hover:scale-[1.02] self-start sm:self-center shrink-0"
              >
                <PlusCircle size={18} aria-hidden="true" />
                <span>Đặt bàn mới</span>
              </Link>
            </div>
          </Motion.div>

          <div className="flex flex-col lg:flex-row gap-6">
            <Motion.aside
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="lg:w-64 shrink-0"
            >
              <div className="bg-white dark:bg-dark-surface rounded-2xl border border-light-border dark:border-dark-border p-3 lg:sticky lg:top-28 space-y-2">
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5">
                  {TABS.map(({ id, label, icon: TabIcon }) => {
                    const isActive = activeTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActiveTab(id)}
                        className={`w-full flex items-center gap-2.5 sm:gap-3 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-medium transition-all text-left
                          ${
                            isActive
                              ? 'bg-primary text-white shadow-glow'
                              : 'text-text-secondary dark:text-text-light hover:bg-light-card dark:hover:bg-dark-card'
                          }`}
                      >
                        <TabIcon size={17} aria-hidden="true" className="shrink-0" />
                        <span className="truncate">{label}</span>
                        {isActive && (
                          <ChevronRight size={16} aria-hidden="true" className="ml-auto hidden lg:block shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-light-border dark:border-dark-border">
                  <button
                    type="button"
                    onClick={() => setShowLogoutConfirm(true)}
                    className="w-full flex items-center justify-center lg:justify-start gap-2.5 px-4 py-2.5 rounded-xl text-sm font-medium text-error hover:bg-error/10 transition-all"
                  >
                    <LogOut size={17} aria-hidden="true" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              </div>
            </Motion.aside>

            <Motion.main
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 }}
              className="flex-1 min-w-0 bg-white dark:bg-dark-surface rounded-2xl border border-light-border dark:border-dark-border p-5 sm:p-6 lg:p-8"
            >
              <AnimatePresence mode="wait">
                {activeTab === 'info' && (
                  <ProfileInfoTab key="info" onOpenEditModal={() => setIsEditModalOpen(true)} />
                )}
                {activeTab === 'reservations' && <ProfileReservationsTab key="reservations" />}
                {activeTab === 'pickup-orders' && <ProfilePickupOrdersTab key="pickup-orders" />}
                {activeTab === 'notifications' && (
                  <Motion.div
                    key="notifications"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    <NotificationSettingsPanel />
                  </Motion.div>
                )}
              </AnimatePresence>
            </Motion.main>
          </div>
        </div>
      </section>

      <ConfirmModal
        isOpen={showLogoutConfirm}
        onClose={() => {
          if (!isLoggingOut) setShowLogoutConfirm(false);
        }}
        onConfirm={handleConfirmLogout}
        title="Xác nhận đăng xuất"
        message="Bạn có chắc chắn muốn đăng xuất khỏi tài khoản FoodHub?"
        confirmText="Đăng xuất"
        cancelText="Ở lại"
        type="warning"
        isLoading={isLoggingOut}
      />

      <ProfileEditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        user={user}
      />
    </PageWrapper>
  );
};

export default Profile;
