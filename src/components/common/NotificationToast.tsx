import toast from 'react-hot-toast';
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
  X,
  XCircle,
} from 'lucide-react';
import { INotification, NotificationType } from '../../types/notification.type';

interface ShowNotificationPopupOptions {
  onActionClick?: (notification: INotification) => void;
}

interface PopupTheme {
  accentBorder: string;
  iconBg: string;
  badgeClass: string;
}

interface PopupConfig extends PopupTheme {
  icon: typeof BellRing;
  badgeText: string;
  actionLabel: string;
  duration: number;
}

const POPUP_THEMES: Record<string, PopupTheme> = {
  emerald: {
    accentBorder: 'border-l-4 border-l-emerald-500',
    iconBg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
  red: {
    accentBorder: 'border-l-4 border-l-red-500',
    iconBg: 'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300',
    badgeClass: 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300',
  },
  orange: {
    accentBorder: 'border-l-4 border-l-orange-500',
    iconBg: 'bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300',
    badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300',
  },
  blue: {
    accentBorder: 'border-l-4 border-l-blue-500',
    iconBg: 'bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
    badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300',
  },
  indigo: {
    accentBorder: 'border-l-4 border-l-indigo-500',
    iconBg: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
  primary: {
    accentBorder: 'border-l-4 border-l-primary',
    iconBg: 'bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300',
    badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300',
  },
  sky: {
    accentBorder: 'border-l-4 border-l-sky-500',
    iconBg: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300',
  },
  amber: {
    accentBorder: 'border-l-4 border-l-amber-500',
    iconBg: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  },
};

const REMINDER_CONFIG: PopupConfig = {
  ...POPUP_THEMES.orange,
  icon: Clock,
  badgeText: 'Nhắc lịch hẹn',
  actionLabel: 'Xem chi tiết',
  duration: 7500,
};

const PICKUP_UPDATE_CONFIG: PopupConfig = {
  ...POPUP_THEMES.blue,
  icon: ShoppingBag,
  badgeText: 'Cập nhật mang về',
  actionLabel: 'Xem đơn hàng',
  duration: 7000,
};

const KITCHEN_NEW_CONFIG: PopupConfig = {
  ...POPUP_THEMES.orange,
  icon: ChefHat,
  badgeText: 'Đơn bếp mới',
  actionLabel: 'Mở màn hình Bếp',
  duration: 8000,
};

const SECURITY_CONFIG: PopupConfig = {
  ...POPUP_THEMES.red,
  icon: ShieldAlert,
  badgeText: 'Bảo mật tài khoản',
  actionLabel: 'Xem tài khoản',
  duration: 7500,
};

const AUTH_WELCOME_CONFIG: PopupConfig = {
  ...POPUP_THEMES.primary,
  icon: Smile,
  badgeText: 'FoodHub',
  actionLabel: 'Xem chi tiết',
  duration: 5000,
};

const STAFF_ACCOUNT_CONFIG: PopupConfig = {
  ...POPUP_THEMES.sky,
  icon: UserCheck,
  badgeText: 'Tài khoản nhân sự',
  actionLabel: 'Xem chi tiết',
  duration: 6500,
};

const DEFAULT_POPUP_CONFIG: PopupConfig = {
  ...POPUP_THEMES.amber,
  icon: AlertTriangle,
  badgeText: 'Thông báo hệ thống',
  actionLabel: 'Xem chi tiết',
  duration: 6500,
};

const POPUP_CONFIG_MAP: Partial<Record<NotificationType, PopupConfig>> = {
  RESERVATION_CREATED: {
    ...POPUP_THEMES.emerald,
    icon: BellRing,
    badgeText: 'Đặt bàn mới',
    actionLabel: 'Xem & Xác nhận',
    duration: 8500,
  },
  RESERVATION_CANCELLED_BY_CUSTOMER: {
    ...POPUP_THEMES.red,
    icon: XCircle,
    badgeText: 'Khách hủy bàn',
    actionLabel: 'Kiểm tra đơn',
    duration: 8500,
  },
  PICKUP_ORDER_CANCELLED_BY_CUSTOMER: {
    ...POPUP_THEMES.red,
    icon: XCircle,
    badgeText: 'Khách hủy món',
    actionLabel: 'Kiểm tra đơn',
    duration: 8500,
  },
  RESERVATION_CONFIRMED: {
    ...POPUP_THEMES.emerald,
    icon: CalendarCheck,
    badgeText: 'Đã xác nhận',
    actionLabel: 'Xem mã QR Check-in',
    duration: 6500,
  },
  RESERVATION_REMINDER: REMINDER_CONFIG,
  PICKUP_ORDER_REMINDER: REMINDER_CONFIG,
  PICKUP_ORDER_CREATED: { ...PICKUP_UPDATE_CONFIG, badgeText: 'Đơn mang về' },
  PICKUP_ORDER_PREPARING: { ...PICKUP_UPDATE_CONFIG, badgeText: 'Bếp đang làm' },
  PICKUP_ORDER_CONFIRMED: PICKUP_UPDATE_CONFIG,
  PICKUP_ORDER_COMPLETED: PICKUP_UPDATE_CONFIG,
  PICKUP_ORDER_READY: {
    ...POPUP_THEMES.emerald,
    icon: ShoppingBag,
    badgeText: 'Món đã sẵn sàng!',
    actionLabel: 'Mở mã nhận món',
    duration: 8500,
  },
  KITCHEN_NEW_BATCH: KITCHEN_NEW_CONFIG,
  KITCHEN_NEW_PICKUP: KITCHEN_NEW_CONFIG,
  KITCHEN_ITEM_READY: {
    ...POPUP_THEMES.emerald,
    icon: UtensilsCrossed,
    badgeText: 'Món sẵn sàng phục vụ',
    actionLabel: 'Xem bàn ăn',
    duration: 8000,
  },
  TABLE_PAYMENT_REQUESTED: {
    ...POPUP_THEMES.indigo,
    icon: CreditCard,
    badgeText: 'Yêu cầu thanh toán',
    actionLabel: 'Kiểm tra ngay',
    duration: 8000,
  },
  PAYMENT_REFUNDED: {
    ...POPUP_THEMES.indigo,
    icon: CreditCard,
    badgeText: 'Hoàn tiền',
    actionLabel: 'Kiểm tra ngay',
    duration: 8000,
  },
  PAYMENT_FAILED: {
    ...POPUP_THEMES.red,
    icon: CreditCard,
    badgeText: 'Thanh toán lỗi',
    actionLabel: 'Kiểm tra ngay',
    duration: 8000,
  },
  AUTH_NEW_DEVICE_LOGIN: SECURITY_CONFIG,
  AUTH_SESSIONS_REVOKED: SECURITY_CONFIG,
  AUTH_PASSWORD_CHANGED: SECURITY_CONFIG,
  AUTH_DAILY_LOGIN: AUTH_WELCOME_CONFIG,
  AUTH_WELCOME: AUTH_WELCOME_CONFIG,
  STAFF_ACCOUNT_CREATED: STAFF_ACCOUNT_CONFIG,
  STAFF_ACCOUNT_LOCKED: STAFF_ACCOUNT_CONFIG,
  STAFF_ACCOUNT_UNLOCKED: STAFF_ACCOUNT_CONFIG,
  STAFF_BRANCH_TRANSFERRED: STAFF_ACCOUNT_CONFIG,
  STAFF_PASSWORD_RESET: STAFF_ACCOUNT_CONFIG,
};

function getPopupConfig(type: NotificationType): PopupConfig {
  const matched = POPUP_CONFIG_MAP[type];
  if (matched) {
    return matched;
  }
  return DEFAULT_POPUP_CONFIG;
}

export function showNotificationPopup(
  notification: INotification,
  options?: ShowNotificationPopupOptions,
) {
  const cfg = getPopupConfig(notification.type);
  const Icon = cfg.icon;

  toast.custom(
    (t) => (
      <div
        role="status"
        aria-live="polite"
        className={`${
          t.visible ? 'animate-enter' : 'animate-leave'
        } max-w-[calc(100vw-2rem)] sm:max-w-md w-full bg-white dark:bg-slate-800 shadow-2xl rounded-2xl pointer-events-auto border border-gray-200 dark:border-slate-700 ${cfg.accentBorder} overflow-hidden transition-all`}
      >
        <div className="p-4">
          <div className="flex items-start gap-3">
            <div className={`p-2.5 rounded-xl shrink-0 ${cfg.iconBg}`}>
              <Icon size={20} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide ${cfg.badgeClass}`}
                >
                  {cfg.badgeText}
                </span>
                <button
                  type="button"
                  onClick={() => toast.dismiss(t.id)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg transition-colors cursor-pointer"
                  aria-label="Đóng thông báo"
                >
                  <X size={15} />
                </button>
              </div>

              <p className="text-sm font-bold text-gray-900 dark:text-white leading-snug">
                {notification.title}
              </p>
              <p className="mt-1 text-xs text-gray-600 dark:text-gray-300 leading-relaxed line-clamp-3">
                {notification.body}
              </p>

              {options?.onActionClick && (
                <div className="mt-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      toast.dismiss(t.id);
                      options.onActionClick?.(notification);
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-dark text-white shadow-xs transition-colors cursor-pointer"
                  >
                    {cfg.actionLabel}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      id: `notif-${notification.id}`,
      duration: cfg.duration,
      position: 'top-right',
    },
  );
}
