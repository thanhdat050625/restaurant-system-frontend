import { act, renderHook } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KitchenFilterProvider, useKitchenFilters } from './KitchenFilterContext';
import { useAuth } from '../auth/AuthContext';
import type { IAuthContext } from '../../types/auth.type';
import type { AuthUser } from '../auth/types/auth.type';

vi.mock('../auth/AuthContext', () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

const createUser = (overrides: Partial<AuthUser> = {}): AuthUser => ({
  id: 'chef-1',
  fullName: 'Đầu Bếp An',
  email: 'bep@example.com',
  provider: 'LOCAL',
  role: 'KITCHEN',
  isActive: true,
  branchId: 'branch-1',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

const mockAuthWithUser = (user: AuthUser | null) => {
  const ctx: IAuthContext = {
    user,
    isAuthenticated: Boolean(user),
    isLoading: false,
    isCheckingAuth: false,
    checkAuth: vi.fn(),
    updateUserProfile: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    requestRegisterOtp: vi.fn(),
    register: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    resendOtp: vi.fn(),
  };
  mockedUseAuth.mockReturnValue(ctx);
};

const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <KitchenFilterProvider>{children}</KitchenFilterProvider>
);

describe('KitchenFilterContext', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    mockAuthWithUser(createUser());
  });

  it('throws when useKitchenFilters is called outside KitchenFilterProvider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useKitchenFilters())).toThrow(
      'useKitchenFilters phải được dùng bên trong KitchenFilterProvider',
    );
    spy.mockRestore();
  });

  it('persists and restores valid filters per user and resets to user branch', () => {
    const { result } = renderHook(() => useKitchenFilters(), { wrapper });

    expect(result.current.sourceFilter).toBe('ALL');
    expect(result.current.statusFilter).toBe('ALL');
    expect(result.current.selectedBranchId).toBe('branch-1');

    act(() => {
      result.current.setSourceFilter('DINE_IN');
      result.current.setStatusFilter('PREPARING');
      result.current.setSelectedBranchId('branch-2');
    });

    const stored = JSON.parse(sessionStorage.getItem('foodhub-kitchen-filters:chef-1') || '{}');
    expect(stored).toEqual({
      sourceFilter: 'DINE_IN',
      statusFilter: 'PREPARING',
      selectedBranchId: 'branch-2',
    });

    const remounted = renderHook(() => useKitchenFilters(), { wrapper });
    expect(remounted.result.current.sourceFilter).toBe('DINE_IN');
    expect(remounted.result.current.statusFilter).toBe('PREPARING');
    expect(remounted.result.current.selectedBranchId).toBe('branch-2');

    act(() => {
      remounted.result.current.resetFilters();
    });

    expect(remounted.result.current.sourceFilter).toBe('ALL');
    expect(remounted.result.current.statusFilter).toBe('ALL');
    expect(remounted.result.current.selectedBranchId).toBe('branch-1');
  });

  it('falls back to defaults when sessionStorage holds corrupted or invalid values', () => {
    sessionStorage.setItem('foodhub-kitchen-filters:chef-1', '{invalid-json');
    const invalidJsonHook = renderHook(() => useKitchenFilters(), { wrapper });
    expect(invalidJsonHook.result.current.sourceFilter).toBe('ALL');
    expect(invalidJsonHook.result.current.selectedBranchId).toBe('branch-1');

    sessionStorage.setItem(
      'foodhub-kitchen-filters:chef-1',
      JSON.stringify({ sourceFilter: 'UNKNOWN', statusFilter: 'BOGUS', selectedBranchId: '' }),
    );
    const invalidValuesHook = renderHook(() => useKitchenFilters(), { wrapper });
    expect(invalidValuesHook.result.current.sourceFilter).toBe('ALL');
    expect(invalidValuesHook.result.current.statusFilter).toBe('ALL');
    expect(invalidValuesHook.result.current.selectedBranchId).toBe('branch-1');
  });

  it('uses branch.id when branchId is missing and supports functional branch updates', () => {
    mockAuthWithUser(createUser({ branchId: null, branch: { id: 'branch-nested' } }));
    const { result } = renderHook(() => useKitchenFilters(), { wrapper });

    expect(result.current.selectedBranchId).toBe('branch-nested');

    act(() => {
      result.current.setSelectedBranchId((prev) => `${prev}-next`);
    });
    expect(result.current.selectedBranchId).toBe('branch-nested-next');
  });
});
