import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  ChevronRight,
  RefreshCw,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { useNotifications } from '../../features/notifications/NotificationContext';
import { NotificationSettingsPanel } from '../../features/notifications/NotificationSettingsPanel';
import {
  formatNotificationRelativeTime,
  getNotificationVisual,
} from '../../features/notifications/notificationVisuals';
import Modal from '../ui/Modal';
import {
  INotification,
  NotificationCategory,
} from '../../types/notification.type';

interface NotificationBellProps {
  /** Giao diện trên thanh Header khách hàng hay Topbar nhân viên/bếp/admin */
  variant?: 'customer' | 'staff';
  /** Khi Header khách hàng đang ở trạng thái nền trong suốt (hero) hay nền đặc */
  isSolidHeader?: boolean;
}

type FilterTab = 'ALL' | 'UNREAD' | NotificationCategory;

function buildFilterTabs(variant: 'customer' | 'staff', role?: string): Array<{ key: FilterTab; label: string }> {
  const base: Array<{ key: FilterTab; label: string }> = [
    { key: 'ALL', label: 'Tất cả' },
    { key: 'UNREAD', label: 'Chưa đọc' },
    { key: 'RESERVATION', label: 'Đặt bàn' },
    { key: 'PICKUP', label: 'Mang về' },
  ];
  if (variant === 'staff') {
    base.push({ key: 'KITCHEN', label: 'Bếp/Bàn' });
  }
  base.push({ key: 'PAYMENT', label: 'Thanh toán' });
  base.push({ key: 'SECURITY', label: 'Bảo mật' });
  if (role === 'STAFF' || role === 'KITCHEN') {
    base.push({ key: 'ACCOUNT', label: 'Tài khoản' });
  }
  if (role === 'ADMIN') {
    base.push({ key: 'SYSTEM', label: 'Hệ thống' });
  }
  return base;
}

function getBellButtonClass(variant: 'customer' | 'staff', isSolidHeader: boolean): string {
  if (variant === 'staff') {
    return 'relative p-2.5 rounded-xl bg-gray-100 hover:bg-orange-50 text-gray-700 hover:text-primary border border-gray-200/80 dark:bg-slate-800 dark:border-slate-700 dark:text-gray-200 dark:hover:bg-slate-700 transition-all cursor-pointer';
  }
  const colorClass = isSolidHeader
    ? 'text-text-primary dark:text-white hover:bg-light-card dark:hover:bg-dark-card'
    : 'text-white hover:bg-white/10';
  return `relative p-2 rounded-full transition-all duration-300 hover:scale-110 cursor-pointer ${colorClass}`;
}

interface NotificationListContentProps {
  isLoading: boolean;
  totalCount: number;
  error: string | null;
  items: INotification[];
  onRetry: () => void;
  onItemClick: (item: INotification) => void;
}

const NotificationListContent: React.FC<NotificationListContentProps> = ({
  isLoading,
  totalCount,
  error,
  items,
  onRetry,
  onItemClick,
}) => {
  if (isLoading && totalCount === 0) {
    return (
      <div className="p-4 space-y-3">
        {[1, 2, 3].map((idx) => (
          <div key={idx} className="flex items-start gap-3 animate-pulse">
            <div className="w-9 h-9 rounded-xl bg-gray-200 dark:bg-slate-700 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 bg-gray-200 dark:bg-slate-700 rounded w-3/4" />
              <div className="h-3 bg-gray-100 dark:bg-slate-800 rounded w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <p className="text-xs text-red-600 dark:text-red-400 mb-2">
          {error}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        >
          <RefreshCw size={13} />
          <span>Thử lại</span>
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="py-10 px-6 text-center">
        <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-500 flex items-center justify-center mx-auto mb-3">
          <Bell size={22} />
        </div>
        <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">
          Chưa có thông báo nào
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Các thông báo về lịch đặt bàn, đơn món ăn và tài khoản sẽ xuất hiện tức thì tại đây.
        </p>
      </div>
    );
  }

  return (
    <>
      {items.map((item) => {
        const visual = getNotificationVisual(item.type);
        const Icon = visual.icon;
        const isUnread = !item.readAt;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onItemClick(item)}
            className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
              isUnread
                ? 'bg-orange-50/60 dark:bg-orange-950/20 hover:bg-orange-50 dark:hover:bg-orange-950/30'
                : 'bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-slate-800/70'
            }`}
          >
            <div className={`p-2 rounded-xl shrink-0 mt-0.5 ${visual.iconClass}`}>
              <Icon size={17} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p
                  className={`text-xs sm:text-sm leading-snug ${
                    isUnread
                      ? 'font-bold text-gray-900 dark:text-white'
                      : 'font-semibold text-gray-700 dark:text-gray-200'
                  }`}
                >
                  {item.title}
                </p>
                {isUnread && (
                  <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1.5" />
                )}
              </div>

              <p className="mt-1 text-xs text-gray-600 dark:text-gray-400 line-clamp-2 leading-relaxed">
                {item.body}
              </p>

              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-gray-400 dark:text-gray-500">
                  {formatNotificationRelativeTime(item.createdAt)}
                </span>
                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary">
                  <span>Xem chi tiết</span>
                  <ChevronRight size={13} />
                </span>
              </div>
            </div>
          </button>
        );
      })}
    </>
  );
};

export const NotificationBell: React.FC<NotificationBellProps> = ({
  variant = 'customer',
  isSolidHeader = true,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    isLoading,
    error,
    soundEnabled,
    toggleSound,
    refreshNotifications,
    markAllAsRead,
    openNotificationTarget,
  } = useNotifications();

  const [isOpen, setIsOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterTab>('ALL');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const filterTabs = useMemo(
    () => buildFilterTabs(variant, user?.role),
    [variant, user?.role],
  );

  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'ALL') return notifications;
    if (activeFilter === 'UNREAD') {
      return notifications.filter((n) => !n.readAt);
    }
    return notifications.filter((n) => n.category === activeFilter);
  }, [notifications, activeFilter]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleToggleOpen = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next) {
      void refreshNotifications(false);
    }
  };

  const handleItemClick = (item: INotification) => {
    setIsOpen(false);
    openNotificationTarget(item);
  };

  const handleOpenSettings = () => {
    setIsOpen(false);
    if (!user?.role || user.role === 'USER') {
      navigate('/profile?tab=notifications');
    } else {
      setIsSettingsOpen(true);
    }
  };

  const bellButtonClass = getBellButtonClass(variant, isSolidHeader);

  return (
    <>
      <div ref={containerRef} className="relative flex items-center gap-1.5">
        {variant === 'staff' && (
          <button
            type="button"
            onClick={toggleSound}
            title={
              soundEnabled
                ? 'Đang bật chuông cảnh báo (Bấm để tắt âm)'
                : 'Đang tắt chuông cảnh báo (Bấm để bật âm)'
            }
            className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
              soundEnabled
                ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300'
                : 'bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-200 dark:bg-slate-800 dark:border-slate-700 dark:text-gray-400'
            }`}
          >
            {soundEnabled ? (
              <>
                <Volume2 size={15} className="text-amber-600 dark:text-amber-400" />
                <span className="hidden sm:inline">Chuông: Bật</span>
              </>
            ) : (
              <>
                <VolumeX size={15} className="text-gray-400" />
                <span className="hidden sm:inline">Chuông: Tắt</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={handleToggleOpen}
          aria-label="Thông báo"
          aria-expanded={isOpen}
          className={bellButtonClass}
        >
          <Bell size={20} className={unreadCount > 0 ? 'animate-bounce' : ''} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-primary text-white text-xs font-bold rounded-full flex items-center justify-center shadow-xs">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {isOpen && (
          <div className="fixed left-3 right-3 top-[4.25rem] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[400px] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-700 overflow-hidden z-50">
            {/* Header */}
            <div className="px-4 py-3 bg-gray-50/90 dark:bg-slate-800/90 border-b border-gray-200 dark:border-slate-700 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  Thông báo
                </h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-primary/15 text-primary">
                    {unreadCount} mới
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleSound}
                  title={soundEnabled ? 'Tắt âm thông báo' : 'Bật âm thông báo'}
                  aria-label={soundEnabled ? 'Tắt âm thông báo' : 'Bật âm thông báo'}
                  className="p-1.5 rounded-lg text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white hover:bg-gray-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
                </button>

                <button
                  type="button"
                  onClick={handleOpenSettings}
                  title="Cài đặt thông báo"
                  aria-label="Cài đặt thông báo"
                  className="p-1.5 rounded-lg text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white hover:bg-gray-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <Settings size={15} />
                </button>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void markAllAsRead()}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                  >
                    <CheckCheck size={14} />
                    <span>Đọc hết</span>
                  </button>
                )}
              </div>
            </div>

            {/* Filter tabs */}
            <div className="px-3 py-2 border-b border-gray-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-white dark:bg-slate-900">
              {filterTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveFilter(tab.key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    activeFilter === tab.key
                      ? 'bg-primary text-white shadow-2xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-slate-800 dark:text-gray-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Body */}
            <div className="max-h-96 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-800">
              <NotificationListContent
                isLoading={isLoading}
                totalCount={notifications.length}
                error={error}
                items={filteredNotifications}
                onRetry={() => void refreshNotifications(true)}
                onItemClick={handleItemClick}
              />
            </div>
          </div>
        )}
      </div>

      {/* Modal cài đặt thông báo nhanh dành cho Staff / Kitchen / Admin ngay trong ca trực */}
      <Modal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        title="Cài đặt thông báo"
        maxWidth="max-w-xl"
      >
        <NotificationSettingsPanel compact />
      </Modal>
    </>
  );
};

export default NotificationBell;
