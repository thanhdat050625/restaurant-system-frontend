import {
  AlertTriangle,
  BellRing,
  CalendarCheck,
  ChefHat,
  Clock,
  CreditCard,
  ShieldAlert,
  ShoppingBag,
  Smile,
  UserCheck,
  UtensilsCrossed,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import {
  INotificationPreferences,
  NotificationCategory,
  NotificationType,
} from '../../types/notification.type';

export const DEFAULT_NOTIFICATION_PREFERENCES: INotificationPreferences = {
  inApp: {
    reservation: true,
    pickup: true,
    kitchen: true,
    payment: true,
    security: true,
    account: true,
  },
  email: {
    reservation: true,
    pickup: true,
  },
  soundEnabled: true,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readBooleanPreference(
  obj: Record<string, unknown> | undefined,
  key: string,
  defaultValue: boolean,
): boolean {
  if (!obj || typeof obj[key] !== 'boolean') {
    return defaultValue;
  }
  return obj[key];
}

// Chuẩn hóa cài đặt từ API để đảm bảo mọi nhóm tùy chọn luôn có giá trị boolean hợp lệ.
export function normalizeNotificationPreferences(
  raw: unknown,
): INotificationPreferences {
  let source: Record<string, unknown> | undefined;
  if (isRecord(raw)) {
    source = isRecord(raw.data) ? raw.data : raw;
  }

  const inAppRaw = source && isRecord(source.inApp) ? source.inApp : undefined;
  const emailRaw = source && isRecord(source.email) ? source.email : undefined;
  const defaults = DEFAULT_NOTIFICATION_PREFERENCES;

  return {
    inApp: {
      reservation: readBooleanPreference(
        inAppRaw,
        'reservation',
        defaults.inApp.reservation,
      ),
      pickup: readBooleanPreference(inAppRaw, 'pickup', defaults.inApp.pickup),
      kitchen: readBooleanPreference(
        inAppRaw,
        'kitchen',
        defaults.inApp.kitchen,
      ),
      payment: readBooleanPreference(
        inAppRaw,
        'payment',
        defaults.inApp.payment,
      ),
      security: readBooleanPreference(
        inAppRaw,
        'security',
        defaults.inApp.security,
      ),
      account: readBooleanPreference(
        inAppRaw,
        'account',
        defaults.inApp.account,
      ),
    },
    email: {
      reservation: readBooleanPreference(
        emailRaw,
        'reservation',
        defaults.email.reservation,
      ),
      pickup: readBooleanPreference(emailRaw, 'pickup', defaults.email.pickup),
    },
    soundEnabled: readBooleanPreference(
      source,
      'soundEnabled',
      defaults.soundEnabled,
    ),
  };
}

export interface NotificationVisual {
  icon: LucideIcon;
  iconClass: string;
  badgeText: string;
  badgeClass: string;
}

export function getNotificationVisual(
  type: NotificationType,
): NotificationVisual {
  switch (type) {
    case 'RESERVATION_CREATED':
      return {
        icon: BellRing,
        iconClass:
          'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
        badgeText: 'Đặt bàn mới',
        badgeClass:
          'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
      };
    case 'RESERVATION_CANCELLED_BY_CUSTOMER':
    case 'PICKUP_ORDER_CANCELLED_BY_CUSTOMER':
    case 'KITCHEN_ITEM_CANCELLED':
      return {
        icon: XCircle,
        iconClass:
          'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300',
        badgeText:
          type === 'RESERVATION_CANCELLED_BY_CUSTOMER'
            ? 'Khách hủy bàn'
            : type === 'PICKUP_ORDER_CANCELLED_BY_CUSTOMER'
              ? 'Khách hủy đơn'
              : 'Hủy món bếp',
        badgeClass:
          'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300',
      };
    case 'RESERVATION_CONFIRMED':
    case 'RESERVATION_BOOKED':
    case 'RESERVATION_AUTO_COMPLETED':
      return {
        icon: CalendarCheck,
        iconClass:
          'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
        badgeText:
          type === 'RESERVATION_AUTO_COMPLETED' ? 'Hoàn tất bữa ăn' : 'Đặt bàn',
        badgeClass:
          'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
      };
    case 'RESERVATION_CANCELLED':
    case 'RESERVATION_NO_SHOW':
    case 'RESERVATION_DEPOSIT_EXPIRED':
      return {
        icon: CalendarCheck,
        iconClass:
          'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300',
        badgeText: 'Đặt bàn',
        badgeClass:
          'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300',
      };
    case 'RESERVATION_PREORDER_UPDATED':
      return {
        icon: CalendarCheck,
        iconClass:
          'bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
        badgeText: 'Món đặt trước',
        badgeClass:
          'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300',
      };
    case 'RESERVATION_REMINDER':
    case 'PICKUP_ORDER_REMINDER':
    case 'PICKUP_ORDER_OVERDUE':
    case 'TABLE_DIRTY_OVERDUE':
      return {
        icon: Clock,
        iconClass:
          'bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300',
        badgeText:
          type === 'TABLE_DIRTY_OVERDUE'
            ? 'Nhắc dọn bàn'
            : type === 'PICKUP_ORDER_OVERDUE'
              ? 'Quá giờ nhận món'
              : 'Nhắc lịch hẹn',
        badgeClass:
          'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300',
      };
    case 'PICKUP_ORDER_CREATED':
    case 'PICKUP_ORDER_CONFIRMED':
    case 'PICKUP_ORDER_PREPARING':
    case 'PICKUP_ORDER_COMPLETED':
    case 'PICKUP_ORDER_CANCELLED':
      return {
        icon: ShoppingBag,
        iconClass:
          type === 'PICKUP_ORDER_CANCELLED'
            ? 'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300'
            : 'bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
        badgeText:
          type === 'PICKUP_ORDER_CREATED'
            ? 'Đơn mang về'
            : type === 'PICKUP_ORDER_PREPARING'
              ? 'Bếp đang làm'
              : type === 'PICKUP_ORDER_CANCELLED'
                ? 'Hủy đơn mang về'
                : 'Cập nhật mang về',
        badgeClass:
          type === 'PICKUP_ORDER_CANCELLED'
            ? 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300'
            : 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300',
      };
    case 'PICKUP_ORDER_READY':
      return {
        icon: ShoppingBag,
        iconClass:
          'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
        badgeText: 'Món đã sẵn sàng',
        badgeClass:
          'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
      };
    case 'KITCHEN_NEW_BATCH':
    case 'KITCHEN_NEW_PICKUP':
      return {
        icon: ChefHat,
        iconClass:
          'bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300',
        badgeText: 'Đơn bếp mới',
        badgeClass:
          'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300',
      };
    case 'KITCHEN_ITEM_READY':
      return {
        icon: UtensilsCrossed,
        iconClass:
          'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
        badgeText: 'Món sẵn sàng phục vụ',
        badgeClass:
          'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
      };
    case 'TABLE_PAYMENT_REQUESTED':
    case 'PAYMENT_FAILED':
    case 'PAYMENT_REFUNDED':
      return {
        icon: CreditCard,
        iconClass:
          type === 'PAYMENT_FAILED'
            ? 'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300'
            : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
        badgeText:
          type === 'TABLE_PAYMENT_REQUESTED'
            ? 'Yêu cầu thanh toán'
            : type === 'PAYMENT_REFUNDED'
              ? 'Hoàn tiền'
              : 'Thanh toán lỗi',
        badgeClass:
          type === 'PAYMENT_FAILED'
            ? 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300'
            : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300',
      };
    case 'AUTH_NEW_DEVICE_LOGIN':
    case 'AUTH_SESSIONS_REVOKED':
    case 'AUTH_PASSWORD_CHANGED':
      return {
        icon: ShieldAlert,
        iconClass:
          'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300',
        badgeText: 'Bảo mật tài khoản',
        badgeClass:
          'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300',
      };
    case 'AUTH_DAILY_LOGIN':
    case 'AUTH_WELCOME':
      return {
        icon: Smile,
        iconClass:
          'bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300',
        badgeText: 'FoodHub',
        badgeClass:
          'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300',
      };
    case 'STAFF_ACCOUNT_CREATED':
    case 'STAFF_ACCOUNT_LOCKED':
    case 'STAFF_ACCOUNT_UNLOCKED':
    case 'STAFF_BRANCH_TRANSFERRED':
    case 'STAFF_PASSWORD_RESET':
      return {
        icon: UserCheck,
        iconClass:
          'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
        badgeText: 'Tài khoản nhân sự',
        badgeClass:
          'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300',
      };
    default:
      return {
        icon: AlertTriangle,
        iconClass:
          'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
        badgeText: 'Thông báo hệ thống',
        badgeClass:
          'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
      };
  }
}

export function formatNotificationCategoryLabel(
  category: NotificationCategory,
): string {
  switch (category) {
    case 'RESERVATION':
      return 'Đặt bàn';
    case 'PICKUP':
      return 'Đơn mang về';
    case 'KITCHEN':
      return 'Bếp & Bàn';
    case 'PAYMENT':
      return 'Thanh toán';
    case 'SECURITY':
      return 'Bảo mật';
    case 'ACCOUNT':
      return 'Tài khoản';
    case 'SYSTEM':
      return 'Hệ thống';
  }
}

export function formatNotificationRelativeTime(isoDate: string): string {
  if (!isoDate) return '';
  const parsedMs = new Date(isoDate).getTime();
  if (Number.isNaN(parsedMs)) return '';

  const diffSec = Math.max(0, Math.floor((Date.now() - parsedMs) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return new Date(parsedMs).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatNotificationDateTime(isoDate: string): string {
  if (!isoDate) return '';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '';

  return parsed.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatCurrencyVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
}

// Trích xuất bản ghi chi tiết từ các cấu trúc phản hồi API mà không dùng ép kiểu any.
export function extractEntityByKey<T extends object>(
  raw: unknown,
  markerKey: keyof T & string,
): T | null {
  if (!isRecord(raw)) return null;
  if (markerKey in raw) {
    return raw as T;
  }
  if (isRecord(raw.data)) {
    if (markerKey in raw.data) {
      return raw.data as T;
    }
    if (isRecord(raw.data.data) && markerKey in raw.data.data) {
      return raw.data.data as T;
    }
  }
  return null;
}
