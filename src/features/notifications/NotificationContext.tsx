import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { notificationService } from '../../services/notificationService';
import { socketService } from '../../services/socketService';
import {
  INotification,
  INotificationPreferences,
  IUpdateNotificationPreferencesDto,
} from '../../types/notification.type';
import {
  NotificationSoundKind,
  useNotificationSound,
} from './hooks/useNotificationSound';
import { showNotificationPopup } from '../../components/common/NotificationToast';
import NotificationDetailModal from '../../components/common/NotificationDetailModal';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  normalizeNotificationPreferences,
} from './notificationVisuals';

interface INotificationContextValue {
  notifications: INotification[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  soundEnabled: boolean;
  preferences: INotificationPreferences;
  isSavingPreferences: boolean;
  toggleSound: () => void;
  updatePreferences: (dto: IUpdateNotificationPreferencesDto) => Promise<void>;
  refreshNotifications: (showLoading?: boolean) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  openNotificationTarget: (notification: INotification) => void;
}

const NotificationContext = createContext<INotificationContextValue | null>(null);

interface ResolvedNotificationAction {
  mode: 'navigate' | 'detail_modal';
  targetUrl?: string;
  actionLabel?: string;
}

interface DetailModalState {
  notification: INotification;
  actionLabel?: string;
  targetUrl?: string;
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extractNotificationsList(response: unknown): INotification[] {
  if (Array.isArray(response)) {
    return response as INotification[];
  }
  if (!isObjectRecord(response)) {
    return [];
  }
  if (Array.isArray(response.items)) {
    return response.items as INotification[];
  }
  if (Array.isArray(response.data)) {
    return response.data as INotification[];
  }
  if (isObjectRecord(response.data) && Array.isArray(response.data.items)) {
    return response.data.items as INotification[];
  }
  return [];
}

function extractUnreadCount(
  response: unknown,
  items: INotification[],
): number {
  if (isObjectRecord(response)) {
    if (typeof response.count === 'number') {
      return response.count;
    }
    if (isObjectRecord(response.data) && typeof response.data.count === 'number') {
      return response.data.count;
    }
  }
  return items.filter((item) => !item.readAt).length;
}

function extractErrorMessage(err: unknown): string {
  if (isObjectRecord(err) && isObjectRecord(err.response)) {
    const data = err.response.data;
    if (isObjectRecord(data) && typeof data.message === 'string' && data.message) {
      return data.message;
    }
  }
  return 'Không thể tải danh sách thông báo.';
}

function getNotificationBranchId(notification: INotification): string | undefined {
  if (notification.data?.branchId) {
    return notification.data.branchId;
  }
  if (notification.branchId) {
    return notification.branchId;
  }
  return undefined;
}

function buildNavigateOrModal(
  targetUrl: string,
  currentUrl: string,
  actionLabel: string,
): ResolvedNotificationAction {
  if (currentUrl === targetUrl) {
    return { mode: 'detail_modal' };
  }
  return { mode: 'navigate', targetUrl, actionLabel };
}

function resolveNotificationAction(
  notification: INotification,
  userRole: string | undefined,
  currentUrl: string,
): ResolvedNotificationAction {
  const resCode = notification.data?.reservationCode;
  const orderCode = notification.data?.orderCode;
  const targetCode = notification.data?.targetCode;
  const tableId = notification.data?.tableId;
  const branchId = getNotificationBranchId(notification);
  const currentPathname = currentUrl.split('?')[0];

  // Thông báo đăng nhập hằng ngày / chào mừng luôn mở modal chi tiết, tránh ép chuyển sang /menu.
  if (
    notification.type === 'AUTH_DAILY_LOGIN' ||
    notification.type === 'AUTH_WELCOME'
  ) {
    return { mode: 'detail_modal' };
  }

  if (notification.category === 'SECURITY') {
    return {
      mode: 'detail_modal',
      targetUrl: currentPathname !== '/profile' ? '/profile' : undefined,
      actionLabel: currentPathname !== '/profile' ? 'Đi tới Tài khoản' : undefined,
    };
  }

  if (
    notification.category === 'ACCOUNT' ||
    notification.type.startsWith('STAFF_')
  ) {
    return {
      mode: 'detail_modal',
      targetUrl: currentPathname !== '/profile' ? '/profile' : undefined,
      actionLabel: currentPathname !== '/profile' ? 'Xem hồ sơ' : undefined,
    };
  }

  if (notification.category === 'SYSTEM' || notification.type === 'ADMIN_SYSTEM_ALERT') {
    if (userRole === 'ADMIN' && currentPathname !== '/admin') {
      return {
        mode: 'detail_modal',
        targetUrl: '/admin',
        actionLabel: 'Về Bảng điều khiển',
      };
    }
    return { mode: 'detail_modal' };
  }

  if (
    notification.type === 'PAYMENT_FAILED' ||
    notification.type === 'PAYMENT_REFUNDED'
  ) {
    let relatedUrl: string | undefined;
    let relatedLabel: string | undefined;

    const effectivePickupCode = orderCode ? orderCode : targetCode;
    const effectiveResCode = resCode ? resCode : targetCode;

    if (notification.data?.targetType === 'PICKUP' || orderCode) {
      if (userRole === 'STAFF' && effectivePickupCode) {
        relatedUrl = `/staff/pickup-orders?code=${encodeURIComponent(effectivePickupCode)}`;
        relatedLabel = 'Xem đơn mang về';
      } else if (userRole === 'ADMIN' && effectivePickupCode) {
        relatedUrl = `/admin/pickup-orders?code=${encodeURIComponent(effectivePickupCode)}`;
        relatedLabel = 'Xem đơn mang về';
      } else if ((!userRole || userRole === 'USER') && effectivePickupCode) {
        relatedUrl = `/profile?tab=pickup-orders&code=${encodeURIComponent(effectivePickupCode)}`;
        relatedLabel = 'Xem đơn mang về';
      }
    } else if (notification.data?.targetType === 'RESERVATION' || resCode) {
      if (userRole === 'STAFF' && effectiveResCode) {
        relatedUrl = `/staff/reservations?code=${encodeURIComponent(effectiveResCode)}`;
        relatedLabel = 'Xem đặt bàn';
      } else if ((!userRole || userRole === 'USER') && effectiveResCode) {
        relatedUrl = `/profile?tab=reservations&code=${encodeURIComponent(effectiveResCode)}`;
        relatedLabel = 'Xem đặt bàn';
      }
    }

    return {
      mode: 'detail_modal',
      targetUrl: relatedUrl && currentUrl !== relatedUrl ? relatedUrl : undefined,
      actionLabel: relatedUrl && currentUrl !== relatedUrl ? relatedLabel : undefined,
    };
  }

  if (
    notification.category === 'PICKUP' ||
    notification.type.startsWith('PICKUP_')
  ) {
    if (userRole === 'STAFF') {
      if (orderCode) {
        return buildNavigateOrModal(
          `/staff/pickup-orders?code=${encodeURIComponent(orderCode)}`,
          currentUrl,
          'Xem đơn mang về',
        );
      }
      return {
        mode: 'detail_modal',
        targetUrl:
          currentPathname !== '/staff/pickup-orders'
            ? '/staff/pickup-orders'
            : undefined,
        actionLabel:
          currentPathname !== '/staff/pickup-orders'
            ? 'Mở Đơn mang về'
            : undefined,
      };
    }

    if (userRole === 'ADMIN') {
      if (orderCode) {
        return buildNavigateOrModal(
          `/admin/pickup-orders?code=${encodeURIComponent(orderCode)}`,
          currentUrl,
          'Xem đơn mang về',
        );
      }
      return {
        mode: 'detail_modal',
        targetUrl:
          currentPathname !== '/admin/pickup-orders'
            ? '/admin/pickup-orders'
            : undefined,
        actionLabel:
          currentPathname !== '/admin/pickup-orders'
            ? 'Mở Đơn mang về'
            : undefined,
      };
    }

    if (userRole === 'KITCHEN') {
      if (currentPathname === '/kitchen') {
        return { mode: 'detail_modal' };
      }
      return {
        mode: 'navigate',
        targetUrl: '/kitchen',
        actionLabel: 'Mở Màn hình Bếp',
      };
    }

    if (orderCode) {
      return buildNavigateOrModal(
        `/profile?tab=pickup-orders&code=${encodeURIComponent(orderCode)}`,
        currentUrl,
        'Xem đơn mang về',
      );
    }
    return {
      mode: 'detail_modal',
      targetUrl:
        currentUrl !== '/profile?tab=pickup-orders'
          ? '/profile?tab=pickup-orders'
          : undefined,
      actionLabel:
        currentUrl !== '/profile?tab=pickup-orders'
          ? 'Xem đơn mang về'
          : undefined,
    };
  }

  if (
    notification.type === 'TABLE_PAYMENT_REQUESTED' ||
    notification.type === 'TABLE_DIRTY_OVERDUE' ||
    notification.category === 'KITCHEN' ||
    notification.type.startsWith('KITCHEN_')
  ) {
    const isKitchenQueueAlert =
      notification.type === 'KITCHEN_NEW_BATCH' ||
      notification.type === 'KITCHEN_NEW_PICKUP';

    if (userRole === 'KITCHEN') {
      if (currentPathname === '/kitchen') {
        return { mode: 'detail_modal' };
      }
      return {
        mode: 'navigate',
        targetUrl: '/kitchen',
        actionLabel: 'Mở Màn hình Bếp',
      };
    }

    if (userRole === 'ADMIN') {
      if (isKitchenQueueAlert) {
        const kitchenUrl = branchId
          ? `/kitchen?branchId=${encodeURIComponent(branchId)}`
          : '/kitchen';
        if (currentPathname === '/kitchen') {
          return { mode: 'detail_modal' };
        }
        return {
          mode: 'navigate',
          targetUrl: kitchenUrl,
          actionLabel: 'Mở Màn hình Bếp',
        };
      }
      return {
        mode: 'detail_modal',
        targetUrl:
          currentPathname !== '/admin/tables' ? '/admin/tables' : undefined,
        actionLabel:
          currentPathname !== '/admin/tables' ? 'Quản lý bàn ăn' : undefined,
      };
    }

    if (userRole === 'STAFF') {
      if (isKitchenQueueAlert) {
        const kitchenUrl = branchId
          ? `/kitchen?branchId=${encodeURIComponent(branchId)}`
          : '/kitchen';
        if (currentPathname === '/kitchen') {
          return { mode: 'detail_modal' };
        }
        return {
          mode: 'navigate',
          targetUrl: kitchenUrl,
          actionLabel: 'Mở Màn hình Bếp',
        };
      }
      if (tableId) {
        return buildNavigateOrModal(
          `/staff/table-turnover?table=${encodeURIComponent(tableId)}`,
          currentUrl,
          'Xem bàn ăn',
        );
      }
      return {
        mode: 'detail_modal',
        targetUrl:
          currentPathname !== '/staff/table-turnover'
            ? '/staff/table-turnover'
            : undefined,
        actionLabel:
          currentPathname !== '/staff/table-turnover'
            ? 'Mở Vận hành bàn'
            : undefined,
      };
    }

    return { mode: 'detail_modal' };
  }

  if (
    notification.category === 'RESERVATION' ||
    notification.type.startsWith('RESERVATION_')
  ) {
    if (userRole === 'STAFF') {
      if (resCode) {
        return buildNavigateOrModal(
          `/staff/reservations?code=${encodeURIComponent(resCode)}`,
          currentUrl,
          'Xem đặt bàn',
        );
      }
      return {
        mode: 'detail_modal',
        targetUrl:
          currentPathname !== '/staff/reservations'
            ? '/staff/reservations'
            : undefined,
        actionLabel:
          currentPathname !== '/staff/reservations'
            ? 'Mở trang Đặt bàn'
            : undefined,
      };
    }

    // Admin và Kitchen không có quyền truy cập /staff/reservations nên luôn xem qua modal chi tiết.
    if (userRole === 'ADMIN') {
      return { mode: 'detail_modal' };
    }
    if (userRole === 'KITCHEN') {
      return {
        mode: 'detail_modal',
        targetUrl: currentPathname !== '/kitchen' ? '/kitchen' : undefined,
        actionLabel: currentPathname !== '/kitchen' ? 'Mở Màn hình Bếp' : undefined,
      };
    }

    if (resCode) {
      return buildNavigateOrModal(
        `/profile?tab=reservations&code=${encodeURIComponent(resCode)}`,
        currentUrl,
        'Xem đặt bàn',
      );
    }
    return {
      mode: 'detail_modal',
      targetUrl:
        currentUrl !== '/profile?tab=reservations'
          ? '/profile?tab=reservations'
          : undefined,
      actionLabel:
        currentUrl !== '/profile?tab=reservations'
          ? 'Xem lịch đặt bàn'
          : undefined,
    };
  }

  return { mode: 'detail_modal' };
}

function resolveSoundKind(notification: INotification): NotificationSoundKind {
  switch (notification.type) {
    case 'RESERVATION_CREATED':
    case 'PICKUP_ORDER_CREATED':
      return 'staff_created';
    case 'RESERVATION_CANCELLED_BY_CUSTOMER':
    case 'PICKUP_ORDER_CANCELLED_BY_CUSTOMER':
    case 'KITCHEN_ITEM_CANCELLED':
    case 'PAYMENT_FAILED':
      return 'staff_cancelled';
    case 'KITCHEN_NEW_BATCH':
    case 'KITCHEN_NEW_PICKUP':
    case 'KITCHEN_ITEM_READY':
    case 'TABLE_PAYMENT_REQUESTED':
    case 'PICKUP_ORDER_READY':
      return 'kitchen';
    case 'AUTH_NEW_DEVICE_LOGIN':
    case 'AUTH_SESSIONS_REVOKED':
    case 'PICKUP_ORDER_OVERDUE':
    case 'TABLE_DIRTY_OVERDUE':
    case 'ADMIN_SYSTEM_ALERT':
      return 'alert';
    default:
      return 'customer';
  }
}

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { soundEnabled, syncSoundEnabled, toggleSound: toggleLocalSound, playSound } =
    useNotificationSound();

  const [notifications, setNotifications] = useState<INotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<INotificationPreferences>(
    DEFAULT_NOTIFICATION_PREFERENCES,
  );
  const [isSavingPreferences, setIsSavingPreferences] = useState<boolean>(false);
  const [detailModalState, setDetailModalState] =
    useState<DetailModalState | null>(null);

  const seenIdsRef = useRef<Set<string>>(new Set());
  // Giữ URL hiện tại trong ref để click thông báo luôn so sánh chính xác mà không làm reconnect socket.
  const currentLocationUrlRef = useRef<string>(`${location.pathname}${location.search}`);
  useEffect(() => {
    currentLocationUrlRef.current = `${location.pathname}${location.search}`;
  }, [location.pathname, location.search]);

  const refreshNotifications = useCallback(
    async (showLoading = false) => {
      if (!isAuthenticated || !user?.id) {
        setNotifications([]);
        setUnreadCount(0);
        return;
      }

      if (showLoading) setIsLoading(true);
      setError(null);

      try {
        const [listRes, countRes] = await Promise.all([
          notificationService.getMyNotifications({ page: 1, limit: 40 }),
          notificationService.getUnreadCount(),
        ]);

        const items = extractNotificationsList(listRes);
        items.forEach((item) => seenIdsRef.current.add(item.id));
        setNotifications(items);

        setUnreadCount(extractUnreadCount(countRes, items));
      } catch (err: unknown) {
        setError(extractErrorMessage(err));
      } finally {
        if (showLoading) setIsLoading(false);
      }
    },
    [isAuthenticated, user?.id],
  );

  const loadPreferences = useCallback(async () => {
    if (!isAuthenticated || !user?.id) {
      setPreferences(DEFAULT_NOTIFICATION_PREFERENCES);
      return;
    }
    try {
      const res = await notificationService.getPreferences();
      const normalized = normalizeNotificationPreferences(res);
      setPreferences(normalized);
      syncSoundEnabled(normalized.soundEnabled);
    } catch {
      // Giữ mặc định nếu chưa tải được
    }
  }, [isAuthenticated, user?.id, syncSoundEnabled]);

  const updatePreferences = useCallback(
    async (dto: IUpdateNotificationPreferencesDto) => {
      setIsSavingPreferences(true);
      try {
        const res = await notificationService.updatePreferences(dto);
        const normalized = normalizeNotificationPreferences(res);
        setPreferences(normalized);
        syncSoundEnabled(normalized.soundEnabled);
      } finally {
        setIsSavingPreferences(false);
      }
    },
    [syncSoundEnabled],
  );

  const toggleSound = useCallback(() => {
    const next = toggleLocalSound();
    setPreferences((prev) => ({ ...prev, soundEnabled: next }));
    if (isAuthenticated && user?.id) {
      notificationService.updatePreferences({ soundEnabled: next }).catch(() => {});
    }
  }, [toggleLocalSound, isAuthenticated, user?.id]);

  const markAsRead = useCallback(async (id: string) => {
    let wasUnread = false;
    setNotifications((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          if (!item.readAt) wasUnread = true;
          return {
            ...item,
            readAt: item.readAt ? item.readAt : new Date().toISOString(),
          };
        }
        return item;
      }),
    );

    if (wasUnread) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }

    try {
      await notificationService.markAsRead(id);
    } catch {
      // Sẽ đồng bộ lại ở lần tải tiếp theo
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    const nowIso = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((item) => (item.readAt ? item : { ...item, readAt: nowIso })),
    );
    setUnreadCount(0);

    try {
      await notificationService.markAllAsRead();
    } catch {
      void refreshNotifications(false);
    }
  }, [refreshNotifications]);

  const openNotificationTarget = useCallback(
    (notification: INotification) => {
      if (!notification.readAt) {
        void markAsRead(notification.id);
      }
      const action = resolveNotificationAction(
        notification,
        user?.role,
        currentLocationUrlRef.current,
      );
      if (action.mode === 'navigate' && action.targetUrl) {
        setDetailModalState(null);
        navigate(action.targetUrl);
        return;
      }

      setDetailModalState({
        notification,
        actionLabel: action.actionLabel,
        targetUrl: action.targetUrl,
      });
    },
    [markAsRead, navigate, user?.role],
  );

  const handleNavigateFromDetailModal = useCallback(() => {
    if (!detailModalState?.targetUrl) {
      setDetailModalState(null);
      return;
    }
    const targetUrl = detailModalState.targetUrl;
    setDetailModalState(null);
    navigate(targetUrl);
  }, [detailModalState, navigate]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      seenIdsRef.current.clear();
      setNotifications([]);
      setUnreadCount(0);
      setPreferences(DEFAULT_NOTIFICATION_PREFERENCES);
      setDetailModalState(null);
      return;
    }

    void Promise.all([refreshNotifications(true), loadPreferences()]);
  }, [isAuthenticated, user?.id, refreshNotifications, loadPreferences]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;

    const socket = socketService.connect(user.id);

    const handleIncomingNotification = (incoming: INotification) => {
      if (!incoming || !incoming.id) return;

      const isAlreadySeen = seenIdsRef.current.has(incoming.id);
      seenIdsRef.current.add(incoming.id);

      setNotifications((prev) => {
        const exists = prev.some((item) => item.id === incoming.id);
        if (exists) return prev;
        return [incoming, ...prev].slice(0, 60);
      });

      if (!isAlreadySeen && !incoming.readAt) {
        setUnreadCount((prev) => prev + 1);
      }

      if (!isAlreadySeen) {
        playSound(resolveSoundKind(incoming));
        showNotificationPopup(incoming, {
          onActionClick: (item) => openNotificationTarget(item),
        });
        window.dispatchEvent(
          new CustomEvent('foodhub:notification', { detail: incoming }),
        );
      }
    };

    const handleReconnect = () => {
      void refreshNotifications(false);
    };

    socketService.on('notification:new', handleIncomingNotification);
    socket.on('connect', handleReconnect);

    return () => {
      socketService.off('notification:new', handleIncomingNotification);
      socket.off('connect', handleReconnect);
    };
  }, [
    isAuthenticated,
    user?.id,
    playSound,
    openNotificationTarget,
    refreshNotifications,
  ]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isLoading,
        error,
        soundEnabled,
        preferences,
        isSavingPreferences,
        toggleSound,
        updatePreferences,
        refreshNotifications,
        markAsRead,
        markAllAsRead,
        openNotificationTarget,
      }}
    >
      {children}
      <NotificationDetailModal
        notification={detailModalState ? detailModalState.notification : null}
        actionLabel={detailModalState ? detailModalState.actionLabel : undefined}
        onNavigateAction={
          detailModalState && detailModalState.targetUrl
            ? handleNavigateFromDetailModal
            : undefined
        }
        onClose={() => setDetailModalState(null)}
      />
    </NotificationContext.Provider>
  );
};

export const useNotifications = (): INotificationContextValue => {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications phải được sử dụng bên trong NotificationProvider');
  }
  return ctx;
};
