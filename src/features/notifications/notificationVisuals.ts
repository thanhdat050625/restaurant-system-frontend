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

const VISUAL_TONES = {
  emerald: {
    iconClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
  red: {
    iconClass: 'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300',
    badgeClass: 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300',
  },
  blue: {
    iconClass: 'bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
    badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300',
  },
  orange: {
    iconClass: 'bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300',
    badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300',
  },
  indigo: {
    iconClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
  sky: {
    iconClass: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300',
  },
  amber: {
    iconClass: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  },
} as const;

type VisualTone = keyof typeof VISUAL_TONES;

function createVisual(
  icon: LucideIcon,
  tone: VisualTone,
  badgeText: string,
): NotificationVisual {
  return {
    icon,
    iconClass: VISUAL_TONES[tone].iconClass,
    badgeText,
    badgeClass: VISUAL_TONES[tone].badgeClass,
  };
}

const DEFAULT_NOTIFICATION_VISUAL = createVisual(
  AlertTriangle,
  'amber',
  'Thông báo hệ thống',
);

const NOTIFICATION_VISUAL_MAP: Partial<Record<NotificationType, NotificationVisual>> = {
  RESERVATION_CREATED: createVisual(BellRing, 'emerald', 'Đặt bàn mới'),
  RESERVATION_CANCELLED_BY_CUSTOMER: createVisual(XCircle, 'red', 'Khách hủy bàn'),
  PICKUP_ORDER_CANCELLED_BY_CUSTOMER: createVisual(XCircle, 'red', 'Khách hủy đơn'),
  KITCHEN_ITEM_CANCELLED: createVisual(XCircle, 'red', 'Hủy món bếp'),
  RESERVATION_CONFIRMED: createVisual(CalendarCheck, 'emerald', 'Đặt bàn'),
  RESERVATION_BOOKED: createVisual(CalendarCheck, 'emerald', 'Đặt bàn'),
  RESERVATION_AUTO_COMPLETED: createVisual(CalendarCheck, 'emerald', 'Hoàn tất bữa ăn'),
  RESERVATION_CANCELLED: createVisual(CalendarCheck, 'red', 'Đặt bàn'),
  RESERVATION_NO_SHOW: createVisual(CalendarCheck, 'red', 'Đặt bàn'),
  RESERVATION_DEPOSIT_EXPIRED: createVisual(CalendarCheck, 'red', 'Đặt bàn'),
  RESERVATION_PREORDER_UPDATED: createVisual(CalendarCheck, 'blue', 'Món đặt trước'),
  RESERVATION_REMINDER: createVisual(Clock, 'orange', 'Nhắc lịch hẹn'),
  PICKUP_ORDER_REMINDER: createVisual(Clock, 'orange', 'Nhắc lịch hẹn'),
  PICKUP_ORDER_OVERDUE: createVisual(Clock, 'orange', 'Quá giờ nhận món'),
  TABLE_DIRTY_OVERDUE: createVisual(Clock, 'orange', 'Nhắc dọn bàn'),
  PICKUP_ORDER_CREATED: createVisual(ShoppingBag, 'blue', 'Đơn mang về'),
  PICKUP_ORDER_CONFIRMED: createVisual(ShoppingBag, 'blue', 'Cập nhật mang về'),
  PICKUP_ORDER_PREPARING: createVisual(ShoppingBag, 'blue', 'Bếp đang làm'),
  PICKUP_ORDER_COMPLETED: createVisual(ShoppingBag, 'blue', 'Cập nhật mang về'),
  PICKUP_ORDER_CANCELLED: createVisual(ShoppingBag, 'red', 'Hủy đơn mang về'),
  PICKUP_ORDER_READY: createVisual(ShoppingBag, 'emerald', 'Món đã sẵn sàng'),
  KITCHEN_NEW_BATCH: createVisual(ChefHat, 'orange', 'Đơn bếp mới'),
  KITCHEN_NEW_PICKUP: createVisual(ChefHat, 'orange', 'Đơn bếp mới'),
  KITCHEN_ITEM_READY: createVisual(UtensilsCrossed, 'emerald', 'Món sẵn sàng phục vụ'),
  TABLE_PAYMENT_REQUESTED: createVisual(CreditCard, 'indigo', 'Yêu cầu thanh toán'),
  PAYMENT_FAILED: createVisual(CreditCard, 'red', 'Thanh toán lỗi'),
  PAYMENT_REFUNDED: createVisual(CreditCard, 'indigo', 'Hoàn tiền'),
  AUTH_NEW_DEVICE_LOGIN: createVisual(ShieldAlert, 'red', 'Bảo mật tài khoản'),
  AUTH_SESSIONS_REVOKED: createVisual(ShieldAlert, 'red', 'Bảo mật tài khoản'),
  AUTH_PASSWORD_CHANGED: createVisual(ShieldAlert, 'red', 'Bảo mật tài khoản'),
  AUTH_DAILY_LOGIN: createVisual(Smile, 'orange', 'FoodHub'),
  AUTH_WELCOME: createVisual(Smile, 'orange', 'FoodHub'),
  STAFF_ACCOUNT_CREATED: createVisual(UserCheck, 'sky', 'Tài khoản nhân sự'),
  STAFF_ACCOUNT_LOCKED: createVisual(UserCheck, 'sky', 'Tài khoản nhân sự'),
  STAFF_ACCOUNT_UNLOCKED: createVisual(UserCheck, 'sky', 'Tài khoản nhân sự'),
  STAFF_BRANCH_TRANSFERRED: createVisual(UserCheck, 'sky', 'Tài khoản nhân sự'),
  STAFF_PASSWORD_RESET: createVisual(UserCheck, 'sky', 'Tài khoản nhân sự'),
};

export function getNotificationVisual(
  type: NotificationType,
): NotificationVisual {
  const visual = NOTIFICATION_VISUAL_MAP[type];
  if (visual) {
    return visual;
  }
  return DEFAULT_NOTIFICATION_VISUAL;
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
