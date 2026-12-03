import axios from 'axios';
import { AuthUser } from '../../features/auth/types/auth.type';

export function buildFallbackAvatar(displayName: string): string {
  const safeName = displayName.trim().length > 0 ? displayName.trim() : 'FoodHub';
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(safeName)}&background=FF6B35&color=fff&bold=true&size=160`;
}

export function getDisplayName(user: AuthUser | null): string {
  if (!user) return 'Khách hàng';
  if (user.fullName && user.fullName.trim().length > 0) return user.fullName.trim();
  if (user.email && user.email.trim().length > 0) return user.email.trim();
  return 'Khách hàng';
}

export function getRawUserAvatar(user: AuthUser | null): string {
  if (!user) return '';
  if (user.avatar && user.avatar.trim().length > 0) return user.avatar.trim();
  if (user.avatarUrl && user.avatarUrl.trim().length > 0) return user.avatarUrl.trim();
  return '';
}

export function formatRoleLabel(role?: string | null): string {
  switch (role) {
    case 'ADMIN':
      return 'Quản trị viên';
    case 'STAFF':
      return 'Nhân viên';
    case 'KITCHEN':
      return 'Nhân viên Bếp';
    case 'USER':
      return 'Khách hàng';
    default:
      return 'Chưa xác định';
  }
}

export function formatProviderLabel(provider?: string | null): string {
  switch (provider) {
    case 'GOOGLE':
      return 'Tài khoản Google';
    case 'LOCAL':
      return 'Email & Mật khẩu';
    default:
      return 'Chưa xác định';
  }
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function extractApiErrorMessage(err: unknown, defaultMessage: string): string {
  if (axios.isAxiosError<{ message?: string | string[] }>(err)) {
    const rawMsg = err.response?.data?.message;
    if (Array.isArray(rawMsg) && rawMsg.length > 0) {
      return rawMsg.join(', ');
    }
    if (typeof rawMsg === 'string' && rawMsg.trim().length > 0) {
      return rawMsg.trim();
    }
  }
  return defaultMessage;
}
