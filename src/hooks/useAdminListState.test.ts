import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type React from 'react';
import { useAdminListState } from './useAdminListState';

describe('hooks/useAdminListState', () => {
  it('initializes with default limit and handles pagination, search, and modal state', () => {
    const { result } = renderHook(() => useAdminListState<{ id: string; name: string }>(20));

    expect(result.current.limit).toBe(20);
    expect(result.current.page).toBe(1);
    expect(result.current.search).toBe('');
    expect(result.current.isModalOpen).toBe(false);
    expect(result.current.editingItem).toBeNull();

    act(() => {
      result.current.handlePageChange(3);
    });
    expect(result.current.page).toBe(3);

    act(() => {
      result.current.handleLimitChange(50);
    });
    expect(result.current.limit).toBe(50);
    expect(result.current.page).toBe(1);

    act(() => {
      result.current.handlePageChange(2);
      result.current.handleSearchChange({
        target: { value: 'Lẩu Thái' },
      } as React.ChangeEvent<HTMLInputElement>);
    });
    expect(result.current.search).toBe('Lẩu Thái');
    expect(result.current.page).toBe(1);

    act(() => {
      result.current.openModal({ id: '1', name: 'Món A' });
    });
    expect(result.current.isModalOpen).toBe(true);
    expect(result.current.editingItem).toEqual({ id: '1', name: 'Món A' });

    act(() => {
      result.current.closeModal();
    });
    expect(result.current.isModalOpen).toBe(false);
    expect(result.current.editingItem).toBeNull();
  });
});
