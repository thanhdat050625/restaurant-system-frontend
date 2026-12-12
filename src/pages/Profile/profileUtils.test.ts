import { describe, it, expect } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import {
  buildFallbackAvatar,
  getDisplayName,
  getRawUserAvatar,
  formatRoleLabel,
  formatProviderLabel,
  extractApiErrorMessage,
} from './profileUtils';
import type { AuthUser } from '../../features/auth/types/auth.type';

const createUser = (overrides: Partial<AuthUser> = {}): AuthUser => ({
  id: 'user-1',
  fullName: 'Nguyen Van A',
  email: 'a@foodhub.vn',
  provider: 'LOCAL',
  role: 'USER',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

describe('profileUtils', () => {
  describe('buildFallbackAvatar', () => {
    it('encodes trimmed display name into avatar url', () => {
      const url = buildFallbackAvatar('  Nguyễn Văn A  ');
      expect(url).toContain('name=Nguy%E1%BB%85n%20V%C4%83n%20A');
      expect(url).toContain('https://ui-avatars.com/api/');
    });

    it('uses FoodHub when display name is blank', () => {
      expect(buildFallbackAvatar('   ')).toContain('name=FoodHub');
    });
  });

  describe('getDisplayName', () => {
    it('returns Khách hàng for null user or blank profile fields', () => {
      expect(getDisplayName(null)).toBe('Khách hàng');
      expect(getDisplayName(createUser({ fullName: '  ', email: '  ' }))).toBe('Khách hàng');
    });

    it('prefers trimmed fullName over email', () => {
      expect(getDisplayName(createUser({ fullName: '  Trần Thị B  ', email: 'b@foodhub.vn' }))).toBe(
        'Trần Thị B',
      );
    });

    it('falls back to email when fullName is empty', () => {
      expect(getDisplayName(createUser({ fullName: '', email: '  b@foodhub.vn  ' }))).toBe(
        'b@foodhub.vn',
      );
    });
  });

  describe('getRawUserAvatar', () => {
    it('returns empty string for null user or missing avatars', () => {
      expect(getRawUserAvatar(null)).toBe('');
      expect(getRawUserAvatar(createUser({ avatar: '  ', avatarUrl: null }))).toBe('');
    });

    it('prefers avatar over avatarUrl and trims whitespace', () => {
      expect(
        getRawUserAvatar(
          createUser({
            avatar: '  https://cdn.test/avatar.png  ',
            avatarUrl: 'https://cdn.test/fallback.png',
          }),
        ),
      ).toBe('https://cdn.test/avatar.png');

      expect(
        getRawUserAvatar(
          createUser({
            avatar: null,
            avatarUrl: '  https://cdn.test/fallback.png  ',
          }),
        ),
      ).toBe('https://cdn.test/fallback.png');
    });
  });

  describe('formatRoleLabel', () => {
    it('maps all known roles and handles unknown values', () => {
      expect(formatRoleLabel('ADMIN')).toBe('Quản trị viên');
      expect(formatRoleLabel('STAFF')).toBe('Nhân viên');
      expect(formatRoleLabel('KITCHEN')).toBe('Nhân viên Bếp');
      expect(formatRoleLabel('USER')).toBe('Khách hàng');
      expect(formatRoleLabel('OTHER')).toBe('Chưa xác định');
      expect(formatRoleLabel(null)).toBe('Chưa xác định');
    });
  });

  describe('formatProviderLabel', () => {
    it('maps known providers and handles unknown values', () => {
      expect(formatProviderLabel('GOOGLE')).toBe('Tài khoản Google');
      expect(formatProviderLabel('LOCAL')).toBe('Email & Mật khẩu');
      expect(formatProviderLabel(undefined)).toBe('Chưa xác định');
    });
  });

  describe('extractApiErrorMessage', () => {
    const makeAxiosError = (data: { message?: string | string[] }) =>
      new AxiosError('Request failed', '400', undefined, undefined, {
        status: 400,
        statusText: 'Bad Request',
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data,
      });

    it('joins array error messages from AxiosError response', () => {
      const err = makeAxiosError({ message: ['Email invalid', 'Password too short'] });
      expect(extractApiErrorMessage(err, 'Default error')).toBe('Email invalid, Password too short');
    });

    it('returns trimmed string error message from AxiosError response', () => {
      const err = makeAxiosError({ message: '  Sai mật khẩu  ' });
      expect(extractApiErrorMessage(err, 'Default error')).toBe('Sai mật khẩu');
    });

    it('returns defaultMessage for blank Axios messages or non-Axios errors', () => {
      expect(extractApiErrorMessage(makeAxiosError({ message: [] }), 'Fallback')).toBe('Fallback');
      expect(extractApiErrorMessage(makeAxiosError({ message: '   ' }), 'Fallback')).toBe('Fallback');
      expect(extractApiErrorMessage(new Error('Boom'), 'Fallback')).toBe('Fallback');
    });
  });
});
