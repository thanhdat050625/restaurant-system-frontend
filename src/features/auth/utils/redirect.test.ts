import { describe, it, expect } from 'vitest';
import { getSafeRedirectPath } from './redirect';

describe('features/auth/utils/redirect', () => {
  it('returns root for null, undefined, non-string, or protocol-relative paths', () => {
    expect(getSafeRedirectPath(null)).toBe('/');
    expect(getSafeRedirectPath(undefined)).toBe('/');
    expect(getSafeRedirectPath({ pathname: 123 })).toBe('/');
    expect(getSafeRedirectPath({ pathname: 'https://evil.test' })).toBe('/');
    expect(getSafeRedirectPath({ pathname: '//evil.test/steal' })).toBe('/');
  });

  it('blocks auth routes to prevent redirect loops', () => {
    expect(getSafeRedirectPath({ pathname: '/login' })).toBe('/');
    expect(getSafeRedirectPath({ pathname: '/register' })).toBe('/');
    expect(getSafeRedirectPath({ pathname: '/forgot-password' })).toBe('/');
  });

  it('preserves valid relative path and optional query string', () => {
    expect(getSafeRedirectPath({ pathname: '/reservation' })).toBe('/reservation');
    expect(getSafeRedirectPath({ pathname: '/reservation', search: '?branchId=1' })).toBe(
      '/reservation?branchId=1',
    );
    expect(getSafeRedirectPath({ pathname: '/profile', search: 99 })).toBe('/profile');
  });
});
