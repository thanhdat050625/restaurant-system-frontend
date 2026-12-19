import axios from 'axios';
import {
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  PackageCheck,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { PickupOrderStatus } from '../../types/pickup-order.type';

export interface PickupStatusMeta {
  label: string;
  badge: string;
  cardBg: string;
  icon: LucideIcon;
}

export const PICKUP_STATUS_CONFIG: Record<PickupOrderStatus, PickupStatusMeta> = {
  PENDING: {
    label: 'Chờ duyệt',
    badge:
      'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
    cardBg: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    icon: Clock,
  },
  CONFIRMED: {
    label: 'Đã nhận đơn',
    badge:
      'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60',
    cardBg: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
    icon: CheckCircle2,
  },
  PREPARING: {
    label: 'Bếp đang làm',
    badge:
      'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/60',
    cardBg: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300',
    icon: ChefHat,
  },
  READY: {
    label: 'Sẵn sàng lấy',
    badge:
      'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
    cardBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    icon: PackageCheck,
  },
  COMPLETED: {
    label: 'Đã giao',
    badge:
      'bg-gray-100 text-gray-800 border-gray-200 dark:bg-slate-800 dark:text-gray-300 dark:border-slate-700',
    cardBg: 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-gray-200',
    icon: Check,
  },
  CANCELLED: {
    label: 'Đã hủy',
    badge:
      'bg-red-100 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/60',
    cardBg: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300',
    icon: XCircle,
  },
};

export interface PickupNextAction {
  nextStatus: PickupOrderStatus;
  tableLabel: string;
  tableTitle: string;
  tableClassName: string;
  cardLabel: string;
  cardClassName: string;
  modalLabel: string;
  modalClassName: string;
  icon: LucideIcon;
}

export const PICKUP_NEXT_ACTIONS: Partial<Record<PickupOrderStatus, PickupNextAction>> = {
  PENDING: {
    nextStatus: 'CONFIRMED',
    tableLabel: 'Duyệt đơn',
    tableTitle: 'Xác nhận nhận đơn',
    tableClassName:
      'bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:hover:bg-blue-900/60 dark:text-blue-300',
    cardLabel: 'Tiếp nhận',
    cardClassName: 'bg-blue-600 hover:bg-blue-700 text-white',
    modalLabel: 'Xác nhận nhận đơn (CONFIRMED)',
    modalClassName: 'bg-blue-600 hover:bg-blue-700 text-white',
    icon: CheckCircle2,
  },
  CONFIRMED: {
    nextStatus: 'PREPARING',
    tableLabel: 'Bếp làm',
    tableTitle: 'Chuyển bếp làm món',
    tableClassName:
      'bg-purple-50 hover:bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:hover:bg-purple-900/60 dark:text-purple-300',
    cardLabel: 'Báo bếp nấu',
    cardClassName: 'bg-purple-600 hover:bg-purple-700 text-white',
    modalLabel: 'Chuyển bếp nấu món (PREPARING)',
    modalClassName: 'bg-purple-600 hover:bg-purple-700 text-white',
    icon: ChefHat,
  },
  PREPARING: {
    nextStatus: 'READY',
    tableLabel: 'Sẵn sàng',
    tableTitle: 'Món đã sẵn sàng lấy',
    tableClassName:
      'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 dark:text-emerald-300',
    cardLabel: 'Đã nấu xong',
    cardClassName: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    modalLabel: 'Món đã xong - Sẵn sàng lấy (READY)',
    modalClassName: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    icon: PackageCheck,
  },
  READY: {
    nextStatus: 'COMPLETED',
    tableLabel: 'Hoàn thành',
    tableTitle: 'Khách đã nhận món',
    tableClassName:
      'bg-gray-800 hover:bg-gray-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white',
    cardLabel: 'Đã giao món',
    cardClassName: 'bg-primary hover:bg-primary-dark text-white',
    modalLabel: 'Khách đã nhận món - Hoàn tất (COMPLETED)',
    modalClassName: 'bg-gray-900 hover:bg-black dark:bg-slate-700 dark:hover:bg-slate-600 text-white',
    icon: CheckCircle2,
  },
};

export const getPickupApiErrorMessage = (err: unknown, fallbackMessage: string): string => {
  if (axios.isAxiosError<{ message?: string }>(err) && err.response?.data?.message) {
    return err.response.data.message;
  }
  return fallbackMessage;
};

export const parsePickupVerifyCode = (rawInput: string): string => {
  let code = rawInput.trim();
  try {
    const parsed: unknown = JSON.parse(code);
    if (parsed && typeof parsed === 'object' && 'code' in parsed) {
      const extracted = (parsed as { code?: unknown }).code;
      if (extracted) {
        code = String(extracted).trim();
      }
    }
  } catch {
    // Plain code string rather than JSON payload
  }
  return code.replace(/^["']|["']$/g, '').toUpperCase();
};
