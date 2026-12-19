import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { KitchenSourceFilter, KitchenStatusFilter } from '../../types/kitchen.type';

interface KitchenFilterState {
  sourceFilter: KitchenSourceFilter;
  statusFilter: KitchenStatusFilter;
  selectedBranchId: string;
}

interface KitchenFilterContextValue extends KitchenFilterState {
  setSourceFilter: (value: KitchenSourceFilter) => void;
  setStatusFilter: (value: KitchenStatusFilter) => void;
  setSelectedBranchId: React.Dispatch<React.SetStateAction<string>>;
  resetFilters: () => void;
}

const STORAGE_KEY_PREFIX = 'foodhub-kitchen-filters:';

const createDefaultState = (branchId: string): KitchenFilterState => ({
  sourceFilter: 'ALL',
  statusFilter: 'ALL',
  selectedBranchId: branchId,
});

const readStoredFilters = (userId: string | undefined, fallbackBranchId: string): KitchenFilterState => {
  if (!userId) return createDefaultState(fallbackBranchId);
  try {
    const raw = sessionStorage.getItem(`${STORAGE_KEY_PREFIX}${userId}`);
    if (!raw) return createDefaultState(fallbackBranchId);
    const parsed = JSON.parse(raw) as Partial<KitchenFilterState>;
    const validSources: KitchenSourceFilter[] = ['ALL', 'DINE_IN', 'PICKUP'];
    const validStatuses: KitchenStatusFilter[] = ['ALL', 'QUEUED', 'PREPARING', 'READY', 'SERVED', 'CANCELLED'];

    return {
      sourceFilter: parsed.sourceFilter && validSources.includes(parsed.sourceFilter)
        ? parsed.sourceFilter
        : 'ALL',
      statusFilter: parsed.statusFilter && validStatuses.includes(parsed.statusFilter)
        ? parsed.statusFilter
        : 'ALL',
      selectedBranchId: typeof parsed.selectedBranchId === 'string' && parsed.selectedBranchId.length > 0
        ? parsed.selectedBranchId
        : fallbackBranchId,
    };
  } catch {
    return createDefaultState(fallbackBranchId);
  }
};

const resolveUserBranchId = (user: ReturnType<typeof useAuth>['user']): string => {
  if (user?.branchId) return user.branchId;
  if (user?.branch?.id) return user.branch.id;
  return '';
};

const KitchenFilterContext = createContext<KitchenFilterContextValue | null>(null);

export const KitchenFilterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const userId = user?.id;
  const userBranchId = resolveUserBranchId(user);

  const [state, setState] = useState<KitchenFilterState>(() =>
    readStoredFilters(userId, userBranchId),
  );

  useEffect(() => {
    setState(readStoredFilters(userId, userBranchId));
  }, [userId, userBranchId]);

  useEffect(() => {
    if (!userId) return;
    try {
      sessionStorage.setItem(`${STORAGE_KEY_PREFIX}${userId}`, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [userId, state]);

  const setSourceFilter = useCallback((sourceFilter: KitchenSourceFilter) => {
    setState((prev) => ({ ...prev, sourceFilter }));
  }, []);

  const setStatusFilter = useCallback((statusFilter: KitchenStatusFilter) => {
    setState((prev) => ({ ...prev, statusFilter }));
  }, []);

  const setSelectedBranchId = useCallback<React.Dispatch<React.SetStateAction<string>>>(
    (action) => {
      setState((prev) => ({
        ...prev,
        selectedBranchId:
          typeof action === 'function' ? action(prev.selectedBranchId) : action,
      }));
    },
    [],
  );

  const resetFilters = useCallback(() => {
    setState(createDefaultState(userBranchId));
  }, [userBranchId]);

  return (
    <KitchenFilterContext.Provider
      value={{
        sourceFilter: state.sourceFilter,
        statusFilter: state.statusFilter,
        selectedBranchId: state.selectedBranchId,
        setSourceFilter,
        setStatusFilter,
        setSelectedBranchId,
        resetFilters,
      }}
    >
      {children}
    </KitchenFilterContext.Provider>
  );
};

export const useKitchenFilters = (): KitchenFilterContextValue => {
  const ctx = useContext(KitchenFilterContext);
  if (!ctx) {
    throw new Error('useKitchenFilters phải được dùng bên trong KitchenFilterProvider');
  }
  return ctx;
};
