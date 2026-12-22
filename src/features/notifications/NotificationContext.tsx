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

function buildDetailModalWithLink(
  targetUrl: string,
  currentValue: string,
  actionLabel: string,
): ResolvedNotificationAction {
  if (currentValue === targetUrl) {
    return { mode: 'detail_modal' };
  }
  return { mode: 'detail_modal', targetUrl, actionLabel };
}

function buildKitchenQueueAction(
  currentPathname: string,
  branchId?: string,
): ResolvedNotificationAction {
  if (currentPathname === '/kitchen') {
    return { mode: 'detail_modal' };
  }
  const targetUrl = branchId
    ? `/kitchen?branchId=${encodeURIComponent(branchId)}`
    : '/kitchen';
  return {
    mode: 'navigate',
    targetUrl,
    actionLabel: 'Mở Màn hình Bếp',
  };
}

function isCustomerRole(userRole: string | undefined): boolean {
  return !userRole || userRole === 'USER';
}

function resolvePaymentPickupLink(
  code: string | null | undefined,
  userRole: string | undefined,
  currentUrl: string,
): ResolvedNotificationAction {
  if (!code) return { mode: 'detail_modal' };
  const encoded = encodeURIComponent(code);
  if (userRole === 'STAFF') {
    return buildDetailModalWithLink(`/staff/pickup-orders?code=${encoded}`, currentUrl, 'Xem đơn mang về');
  }
  if (userRole === 'ADMIN') {
    return buildDetailModalWithLink(`/admin/pickup-orders?code=${encoded}`, currentUrl, 'Xem đơn mang về');
  }
  if (isCustomerRole(userRole)) {
    return buildDetailModalWithLink(`/profile?tab=pickup-orders&code=${encoded}`, currentUrl, 'Xem đơn mang về');
  }
  return { mode: 'detail_modal' };
}

function resolvePaymentReservationLink(
  code: string | null | undefined,
  userRole: string | undefined,
  currentUrl: string,
): ResolvedNotificationAction {
  if (!code) return { mode: 'detail_modal' };
  const encoded = encodeURIComponent(code);
  if (userRole === 'STAFF') {
    return buildDetailModalWithLink(`/staff/reservations?code=${encoded}`, currentUrl, 'Xem đặt bàn');
  }
  if (isCustomerRole(userRole)) {
    return buildDetailModalWithLink(`/profile?tab=reservations&code=${encoded}`, currentUrl, 'Xem đặt bàn');
  }
  return { mode: 'detail_modal' };
}

function resolvePaymentNotificationAction(
  notification: INotification,
  userRole: string | undefined,
  currentUrl: string,
): ResolvedNotificationAction {
  const orderCode = notification.data?.orderCode;
  const resCode = notification.data?.reservationCode;
  const targetCode = notification.data?.targetCode;

  if (notification.data?.targetType === 'PICKUP' || orderCode) {
    return resolvePaymentPickupLink(orderCode ? orderCode : targetCode, userRole, currentUrl);
  }

  if (notification.data?.targetType === 'RESERVATION' || resCode) {
    return resolvePaymentReservationLink(resCode ? resCode : targetCode, userRole, currentUrl);
  }

  return { mode: 'detail_modal' };
}

function resolvePickupNotificationAction(
  orderCode: string | undefined,
  userRole: string | undefined,
  currentUrl: string,
  currentPathname: string,
): ResolvedNotificationAction {
  if (userRole === 'STAFF') {
    if (orderCode) {
      return buildNavigateOrModal(
        `/staff/pickup-orders?code=${encodeURIComponent(orderCode)}`,
        currentUrl,
        'Xem đơn mang về',
      );
    }
    return buildDetailModalWithLink('/staff/pickup-orders', currentPathname, 'Mở Đơn mang về');
  }

  if (userRole === 'ADMIN') {
    if (orderCode) {
      return buildNavigateOrModal(
        `/admin/pickup-orders?code=${encodeURIComponent(orderCode)}`,
        currentUrl,
        'Xem đơn mang về',
      );
    }
    return buildDetailModalWithLink('/admin/pickup-orders', currentPathname, 'Mở Đơn mang về');
  }

  if (userRole === 'KITCHEN') {
    return buildKitchenQueueAction(currentPathname);
  }

  if (orderCode) {
    return buildNavigateOrModal(
      `/profile?tab=pickup-orders&code=${encodeURIComponent(orderCode)}`,
      currentUrl,
      'Xem đơn mang về',
    );
  }
  return buildDetailModalWithLink('/profile?tab=pickup-orders', currentUrl, 'Xem đơn mang về');
}

function resolveStaffTablePaymentAction(
  reservationCode: string | undefined,
  tableId: string | undefined,
  currentUrl: string,
  currentPathname: string,
): ResolvedNotificationAction {
  if (reservationCode) {
    return buildNavigateOrModal(
      `/staff/reservations?code=${encodeURIComponent(reservationCode)}&settle=1`,
      currentUrl,
      'Mở quyết toán',
    );
  }
  if (tableId) {
    return buildNavigateOrModal(
      `/staff/reservations?settleTable=${encodeURIComponent(tableId)}`,
      currentUrl,
      'Mở quyết toán',
    );
  }
  return buildDetailModalWithLink('/staff/reservations', currentPathname, 'Mở trang Đặt bàn');
}

function resolveKitchenOrTableNotificationAction(
  notification: INotification,
  userRole: string | undefined,
  currentUrl: string,
  currentPathname: string,
): ResolvedNotificationAction {
  const isKitchenQueueAlert =
    notification.type === 'KITCHEN_NEW_BATCH' ||
    notification.type === 'KITCHEN_NEW_PICKUP';
  const branchId = getNotificationBranchId(notification);
  const tableId = notification.data?.tableId;

  if (userRole === 'KITCHEN') {
    return buildKitchenQueueAction(currentPathname);
  }

  if (userRole === 'ADMIN') {
    if (isKitchenQueueAlert) {
      return buildKitchenQueueAction(currentPathname, branchId);
    }
    return buildDetailModalWithLink('/admin/tables', currentPathname, 'Quản lý bàn ăn');
  }

  if (userRole === 'STAFF') {
    if (notification.type === 'TABLE_PAYMENT_REQUESTED') {
      return resolveStaffTablePaymentAction(
        notification.data?.reservationCode,
        tableId,
        currentUrl,
        currentPathname,
      );
    }
    if (isKitchenQueueAlert) {
      return buildKitchenQueueAction(currentPathname, branchId);
    }
    if (tableId) {
      return buildNavigateOrModal(
        `/staff/table-turnover?table=${encodeURIComponent(tableId)}`,
        currentUrl,
        'Xem bàn ăn',
      );
    }
    return buildDetailModalWithLink('/staff/table-turnover', currentPathname, 'Mở Vận hành bàn');
  }

  return { mode: 'detail_modal' };
}

function resolveReservationNotificationAction(
  resCode: string | undefined,
  userRole: string | undefined,
  currentUrl: string,
  currentPathname: string,
): ResolvedNotificationAction {
  if (userRole === 'STAFF') {
    if (resCode) {
      return buildNavigateOrModal(
        `/staff/reservations?code=${encodeURIComponent(resCode)}`,
        currentUrl,
        'Xem đặt bàn',
      );
    }
    return buildDetailModalWithLink('/staff/reservations', currentPathname, 'Mở trang Đặt bàn');
  }

  // Admin và Kitchen không có quyền truy cập /staff/reservations nên luôn xem qua modal chi tiết.
  if (userRole === 'ADMIN') {
    return { mode: 'detail_modal' };
  }
  if (userRole === 'KITCHEN') {
    return buildDetailModalWithLink('/kitchen', currentPathname, 'Mở Màn hình Bếp');
  }

  if (resCode) {
    return buildNavigateOrModal(
      `/profile?tab=reservations&code=${encodeURIComponent(resCode)}`,
      currentUrl,
      'Xem đặt bàn',
    );
  }
  return buildDetailModalWithLink('/profile?tab=reservations', currentUrl, 'Xem lịch đặt bàn');
}

function isKitchenOrTableNotification(notification: INotification): boolean {
  return (
    notification.type === 'TABLE_PAYMENT_REQUESTED' ||
    notification.type === 'TABLE_DIRTY_OVERDUE' ||
    notification.category === 'KITCHEN' ||
    notification.type.startsWith('KITCHEN_')
  );
}

function resolveGeneralNotificationAction(
  notification: INotification,
  userRole: string | undefined,
  currentPathname: string,
): ResolvedNotificationAction | null {
  // Thông báo đăng nhập hằng ngày / chào mừng luôn mở modal chi tiết, tránh ép chuyển sang /menu.
  if (notification.type === 'AUTH_DAILY_LOGIN' || notification.type === 'AUTH_WELCOME') {
    return { mode: 'detail_modal' };
  }
  if (notification.category === 'SECURITY') {
    return buildDetailModalWithLink('/profile', currentPathname, 'Đi tới Tài khoản');
  }
  if (notification.category === 'ACCOUNT' || notification.type.startsWith('STAFF_')) {
    return buildDetailModalWithLink('/profile', currentPathname, 'Xem hồ sơ');
  }
  if (notification.category === 'SYSTEM' || notification.type === 'ADMIN_SYSTEM_ALERT') {
    if (userRole === 'ADMIN') {
      return buildDetailModalWithLink('/admin', currentPathname, 'Về Bảng điều khiển');
    }
    return { mode: 'detail_modal' };
  }
  return null;
}

function resolveNotificationAction(
  notification: INotification,
  userRole: string | undefined,
  currentUrl: string,
): ResolvedNotificationAction {
  const currentPathname = currentUrl.split('?')[0];

  const generalAction = resolveGeneralNotificationAction(notification, userRole, currentPathname);
  if (generalAction) {
    return generalAction;
  }

  if (notification.type === 'PAYMENT_FAILED' || notification.type === 'PAYMENT_REFUNDED') {
    return resolvePaymentNotificationAction(notification, userRole, currentUrl);
  }

  if (notification.category === 'PICKUP' || notification.type.startsWith('PICKUP_')) {
    return resolvePickupNotificationAction(
      notification.data?.orderCode,
      userRole,
      currentUrl,
      currentPathname,
    );
  }

  if (isKitchenOrTableNotification(notification)) {
    return resolveKitchenOrTableNotificationAction(
      notification,
      userRole,
      currentUrl,
      currentPathname,
    );
  }

  if (notification.category === 'RESERVATION' || notification.type.startsWith('RESERVATION_')) {
    return resolveReservationNotificationAction(
      notification.data?.reservationCode,
      userRole,
      currentUrl,
      currentPathname,
    );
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
