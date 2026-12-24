import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ChefHat,
  RefreshCw,
  Sun,
  Moon,
  Wifi,
  WifiOff,
  Utensils,
  ShoppingBag,
  Clock,
  Flame,
  BellRing,
  AlertCircle,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../features/auth/AuthContext';
import { useKitchenFilters } from '../../features/kitchen/KitchenFilterContext';
import { useNotifications } from '../../features/notifications/NotificationContext';
import { useTheme } from '../../hooks/ThemeContext';
import { useSocketConnectionStatus } from '../../hooks/useSocketConnectionStatus';
import { kitchenService } from '../../services/kitchenService';
import { branchService } from '../../services/admin/branchService';
import { socketService } from '../../services/socketService';
import Modal from '../../components/ui/Modal';
import RealtimeStatusBanner from '../../components/common/RealtimeStatusBanner';
import { IBranch } from '../../types/admin/branch.type';
import { IDineInOrderItem, KitchenItemStatus } from '../../types/dine-in.type';
import {
  IKitchenDineInBatch,
  IKitchenPickupOrder,
  IKitchenQueueSummary,
  KitchenPickupTransitionStatus,
  KitchenSourceFilter,
  KitchenStatusFilter,
} from '../../types/kitchen.type';
import { KitchenDineInBatchCard } from './KitchenDineInBatchCard';
import { KitchenPickupOrderCard } from './KitchenPickupOrderCard';

interface CancelTargetState {
  item: IDineInOrderItem;
  batchLabel: string;
}

const CANCEL_PRESETS = [
  'Hết nguyên liệu trong ngày',
  'Ngưng phục vụ món này hôm nay',
  'Khách yêu cầu hủy trước khi chế biến',
];

const playChimeSound = () => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playNote = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.18, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration);
    };

    playNote(659.25, 0, 0.18);
    playNote(880, 0.14, 0.28);
  } catch {
    // Ignore browser autoplay restrictions silently
  }
};

const getErrorMsg = (err: unknown, fallback: string): string => {
  const e = err as { response?: { data?: { message?: string | string[] } }; message?: string };
  const raw = e?.response?.data?.message;
  if (Array.isArray(raw)) return raw.join(', ');
  if (typeof raw === 'string' && raw.length > 0) return raw;
  if (typeof e?.message === 'string' && e.message.length > 0) return e.message;
  return fallback;
};

const resolveUserBranchId = (
  user: { branchId?: string | null; branch?: { id?: string | null } | null } | null,
): string => {
  if (user?.branchId) return user.branchId;
  if (user?.branch?.id) return user.branch.id;
  return '';
};

const pickSelectedBranchId = (prev: string, list: IBranch[], userBranchId: string): string => {
  if (prev && list.some((branch) => branch.id === prev)) return prev;
  if (userBranchId) return userBranchId;
  return list[0].id;
};

const resolveActiveBranchName = (
  matchedBranchName: string | undefined,
  userBranchName: string | undefined,
  branchesLoading: boolean,
): string => {
  if (matchedBranchName) return matchedBranchName;
  if (userBranchName) return userBranchName;
  return branchesLoading ? 'Đang tải chi nhánh...' : 'Chưa gán chi nhánh';
};

const getSocketStatusMeta = (status: string): { badgeCls: string; label: string } => {
  if (status === 'connected') {
    return {
      badgeCls:
        'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900/60',
      label: 'Realtime Live',
    };
  }
  if (status === 'connecting') {
    return {
      badgeCls:
        'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900/60',
      label: 'Đang kết nối...',
    };
  }
  return {
    badgeCls:
      'bg-red-50 text-red-600 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900/60',
    label: 'Mất kết nối realtime',
  };
};

const PICKUP_STATUS_FILTER_MAP: Partial<Record<KitchenStatusFilter, string>> = {
  QUEUED: 'CONFIRMED',
  PREPARING: 'PREPARING',
  READY: 'READY',
};

const filterPickupOrders = (
  pickupOrders: IKitchenPickupOrder[],
  sourceFilter: KitchenSourceFilter,
  statusFilter: KitchenStatusFilter,
): IKitchenPickupOrder[] => {
  if (sourceFilter === 'DINE_IN') return [];
  if (statusFilter === 'ALL') return pickupOrders;
  const targetStatus = PICKUP_STATUS_FILTER_MAP[statusFilter];
  return targetStatus ? pickupOrders.filter((o) => o.status === targetStatus) : [];
};

const notifyNewKitchenBatch = (
  payload:
    | {
        table?: { tableNumber?: string };
        batch?: { batchNumber?: number };
        tableNumber?: string;
        batchNumber?: number;
      }
    | undefined,
  userRole: string | undefined,
  soundEnabled: boolean,
) => {
  if (userRole === 'KITCHEN') return;
  const tableNum = payload?.table?.tableNumber ?? payload?.tableNumber ?? 'bàn ăn';
  const batchNum = payload?.batch?.batchNumber ?? payload?.batchNumber;
  const batchSuffix = batchNum ? ` (Đợt #${batchNum})` : '';
  if (soundEnabled) playChimeSound();
  toast.success(`Đơn mới tại ${tableNum}${batchSuffix}!`, { duration: 4500 });
};

const notifyNewPickupOrder = (
  payload: { orderCode?: string } | undefined,
  userRole: string | undefined,
  soundEnabled: boolean,
) => {
  if (userRole === 'KITCHEN') return;
  if (soundEnabled) playChimeSound();
  const codeSuffix = payload?.orderCode ? ` #${payload.orderCode}` : '';
  toast.success(`Có đơn mang về mới${codeSuffix}!`, { duration: 4500 });
};

interface KitchenQueueContentProps {
  loading: boolean;
  errorMsg: string | null;
  displayedBatches: IKitchenDineInBatch[];
  filteredPickupOrders: IKitchenPickupOrder[];
  nowMs: number;
  updatingItemId: string | null;
  updatingBatchId: string | null;
  updatingPickupId: string | null;
  onRetry: () => void;
  onUpdateItemStatus: (itemId: string, status: KitchenItemStatus) => void;
  onRequestCancelItem: (item: IDineInOrderItem, batchLabel: string) => void;
  onUpdateBatchStatus: (batchId: string, status: KitchenItemStatus) => void;
  onUpdatePickupStatus: (orderId: string, nextStatus: KitchenPickupTransitionStatus) => void;
}

const KitchenQueueContent: React.FC<KitchenQueueContentProps> = ({
  loading,
  errorMsg,
  displayedBatches,
  filteredPickupOrders,
  nowMs,
  updatingItemId,
  updatingBatchId,
  updatingPickupId,
  onRetry,
  onUpdateItemStatus,
  onRequestCancelItem,
  onUpdateBatchStatus,
  onUpdatePickupStatus,
}) => {
  if (loading) {
    return (
      <div className="p-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-3">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
          Đang tải danh sách đơn chế biến...
        </p>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="p-8 text-center bg-red-50 dark:bg-red-950/30 rounded-2xl border border-red-200 dark:border-red-900 space-y-3">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
        <p className="text-sm font-bold text-red-700 dark:text-red-300">{errorMsg}</p>
        <button
          type="button"
          onClick={onRetry}
          className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw size={15} />
          <span>Thử lại</span>
        </button>
      </div>
    );
  }

  if (displayedBatches.length + filteredPickupOrders.length === 0) {
    return (
      <div className="p-14 text-center bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-gray-300 dark:border-slate-700 space-y-3">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 flex items-center justify-center mx-auto">
          <CheckCircle2 size={30} />
        </div>
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
          Nhà bếp hiện đang trống đơn!
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">
          Khi khách hàng tại bàn quét QR gọi món hoặc có đơn mang về được duyệt, phiếu bếp sẽ tự động xuất hiện ngay tại đây theo thời gian thực.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
      {displayedBatches.map((batch) => (
        <KitchenDineInBatchCard
          key={`batch-${batch.id}`}
          batch={batch}
          nowMs={nowMs}
          updatingItemId={updatingItemId}
          updatingBatchId={updatingBatchId}
          onUpdateItemStatus={onUpdateItemStatus}
          onRequestCancelItem={onRequestCancelItem}
          onUpdateBatchStatus={onUpdateBatchStatus}
        />
      ))}

      {filteredPickupOrders.map((order) => (
        <KitchenPickupOrderCard
          key={`pickup-${order.id}`}
          order={order}
          updatingOrderId={updatingPickupId}
          onUpdateStatus={onUpdatePickupStatus}
        />
      ))}
    </div>
  );
};

export const KitchenDashboard: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const { soundEnabled } = useNotifications();
  const { isDark, toggleTheme } = useTheme();
  const {
    sourceFilter,
    statusFilter,
    selectedBranchId,
    setSourceFilter,
    setStatusFilter,
    setSelectedBranchId,
  } = useKitchenFilters();

  const userBranchId = resolveUserBranchId(user);
  const needsBranchSelector = user?.role === 'ADMIN' || !userBranchId;

  const [branches, setBranches] = useState<IBranch[]>([]);
  const [branchesLoading, setBranchesLoading] = useState<boolean>(needsBranchSelector);

  const [summary, setSummary] = useState<IKitchenQueueSummary>({
    queuedCount: 0,
    preparingCount: 0,
    readyCount: 0,
    totalActive: 0,
  });
  const [dineInBatches, setDineInBatches] = useState<IKitchenDineInBatch[]>([]);
  const [pickupOrders, setPickupOrders] = useState<IKitchenPickupOrder[]>([]);
  const [resolvedBranchId, setResolvedBranchId] = useState<string>(userBranchId);

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const socketStatus = useSocketConnectionStatus();
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [updatingItemId, setUpdatingItemId] = useState<string | null>(null);
  const [updatingBatchId, setUpdatingBatchId] = useState<string | null>(null);
  const [updatingPickupId, setUpdatingPickupId] = useState<string | null>(null);

  const [cancelTarget, setCancelTarget] = useState<CancelTargetState | null>(null);
  const [cancelReason, setCancelReason] = useState<string>(CANCEL_PRESETS[0]);
  const [cancellingItem, setCancellingItem] = useState<boolean>(false);

  // Live timer tick every 30s for wait-time badges
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  // Load branches if ADMIN or KITCHEN/STAFF without assigned branchId
  useEffect(() => {
    if (!needsBranchSelector) return;
    let active = true;

    const loadBranches = async () => {
      setBranchesLoading(true);
      try {
        const res = await branchService.getBranches();
        const list = Array.isArray(res?.data) ? res.data : [];
        if (!active) return;
        setBranches(list);
        if (list.length > 0) {
          setSelectedBranchId((prev) => pickSelectedBranchId(prev, list, userBranchId));
        }
      } catch {
        // Queue fetch handles empty branch error state if needed
      } finally {
        if (active) setBranchesLoading(false);
      }
    };

    loadBranches();
    return () => {
      active = false;
    };
  }, [needsBranchSelector, userBranchId, setSelectedBranchId]);

  // Chuyển sang đúng chi nhánh khi bấm thông báo đơn bếp (?branchId=...)
  useEffect(() => {
    const branchIdParam = searchParams.get('branchId')?.trim();
    if (!branchIdParam) return;
    if (needsBranchSelector) {
      if (branchesLoading) return;
      if (branches.some((branch) => branch.id === branchIdParam)) {
        setSelectedBranchId(branchIdParam);
      }
    }
    const next = new URLSearchParams(searchParams);
    next.delete('branchId');
    setSearchParams(next, { replace: true });
  }, [
    searchParams,
    setSearchParams,
    needsBranchSelector,
    branchesLoading,
    branches,
    setSelectedBranchId,
  ]);

  const effectiveBranchId = needsBranchSelector
    ? (selectedBranchId || resolvedBranchId || userBranchId)
    : (userBranchId || resolvedBranchId);

  const fetchQueue = useCallback(
    async (showLoader = true) => {
      if (needsBranchSelector && branchesLoading && !selectedBranchId) {
        return;
      }

      if (showLoader) setLoading(true);
      else setRefreshing(true);

      setErrorMsg(null);
      try {
        const branchParam = needsBranchSelector ? selectedBranchId : userBranchId;
        const res = await kitchenService.getKitchenQueue({
          branchId: branchParam || undefined,
          source: sourceFilter,
          status: statusFilter,
        });
        setSummary(res.data.summary);
        setDineInBatches(res.data.dineInBatches ?? []);
        setPickupOrders(res.data.pickupOrders ?? []);
        if (res.data.branchId) {
          setResolvedBranchId(res.data.branchId);
        }
      } catch (err: unknown) {
        setErrorMsg(getErrorMsg(err, 'Không thể tải hàng đợi chế biến của bếp.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedBranchId, userBranchId, sourceFilter, statusFilter, needsBranchSelector, branchesLoading],
  );

  const fetchQueueRef = useRef(fetchQueue);

  useEffect(() => {
    fetchQueueRef.current = fetchQueue;
  }, [fetchQueue]);

  useEffect(() => {
    fetchQueue(true);
  }, [fetchQueue]);

  // Real-time Socket subscriptions for Kitchen room & Branch pickup events
  // Uses fetchQueueRef so filter changes never tear down active socket rooms.
  useEffect(() => {
    if (!effectiveBranchId) return;

    socketService.connect(user?.id ?? null);

    socketService.joinKitchen(effectiveBranchId);
    socketService.joinBranch(effectiveBranchId);

    const handleNewBatch = (payload?: {
      table?: { tableNumber?: string };
      batch?: { batchNumber?: number };
      tableNumber?: string;
      batchNumber?: number;
    }) => {
      notifyNewKitchenBatch(payload, user?.role, soundEnabledRef.current);
      void fetchQueueRef.current(false);
    };

    const handleItemUpdated = () => {
      void fetchQueueRef.current(false);
    };

    const handlePickupCreated = (payload?: { orderCode?: string }) => {
      notifyNewPickupOrder(payload, user?.role, soundEnabledRef.current);
      void fetchQueueRef.current(false);
    };

    const handlePickupStatusChanged = () => {
      void fetchQueueRef.current(false);
    };

    const handleInvoiceClosed = () => {
      void fetchQueueRef.current(false);
    };

    const handleReservationUpdated = () => {
      void fetchQueueRef.current(false);
    };

    socketService.on('kitchen:new_batch', handleNewBatch);
    socketService.on('kitchen:item_updated', handleItemUpdated);
    socketService.on('pickupOrder:created', handlePickupCreated);
    socketService.on('pickupOrder:statusChanged', handlePickupStatusChanged);
    socketService.on('table:invoice_closed', handleInvoiceClosed);
    socketService.on('reservation:updated', handleReservationUpdated);

    return () => {
      socketService.off('kitchen:new_batch', handleNewBatch);
      socketService.off('kitchen:item_updated', handleItemUpdated);
      socketService.off('pickupOrder:created', handlePickupCreated);
      socketService.off('pickupOrder:statusChanged', handlePickupStatusChanged);
      socketService.off('table:invoice_closed', handleInvoiceClosed);
      socketService.off('reservation:updated', handleReservationUpdated);
      socketService.leaveKitchen(effectiveBranchId);
      socketService.leaveBranch(effectiveBranchId);
    };
  }, [effectiveBranchId, user?.id, user?.role]);

  const filteredPickupOrders = useMemo(
    () => filterPickupOrders(pickupOrders, sourceFilter, statusFilter),
    [pickupOrders, sourceFilter, statusFilter],
  );

  const displayedBatches = useMemo(() => {
    if (sourceFilter === 'PICKUP') return [];
    return dineInBatches;
  }, [dineInBatches, sourceFilter]);

  const handleUpdateItemStatus = async (itemId: string, status: KitchenItemStatus) => {
    setUpdatingItemId(itemId);
    try {
      await kitchenService.updateOrderItemStatus(itemId, { status });
      toast.success('Đã cập nhật trạng thái món!');
      await fetchQueue(false);
    } catch (err: unknown) {
      toast.error(getErrorMsg(err, 'Không thể cập nhật trạng thái món.'));
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleConfirmCancelItem = async () => {
    if (!cancelTarget) return;
    const reason = cancelReason.trim();
    if (!reason) {
      toast.error('Vui lòng nhập hoặc chọn lý do hủy món.');
      return;
    }

    setCancellingItem(true);
    try {
      await kitchenService.updateOrderItemStatus(cancelTarget.item.id, {
        status: 'CANCELLED',
        cancelledReason: reason,
      });
      toast.success(`Đã báo hết/hủy món "${cancelTarget.item.menuItem?.name}".`);
      setCancelTarget(null);
      await fetchQueue(false);
    } catch (err: unknown) {
      toast.error(getErrorMsg(err, 'Không thể hủy món.'));
    } finally {
      setCancellingItem(false);
    }
  };

  const handleUpdateBatchStatus = async (batchId: string, status: KitchenItemStatus) => {
    setUpdatingBatchId(batchId);
    try {
      await kitchenService.updateOrderBatchStatus(batchId, { status });
      toast.success('Đã cập nhật trạng thái cả đợt gọi món!');
      await fetchQueue(false);
    } catch (err: unknown) {
      toast.error(getErrorMsg(err, 'Không thể cập nhật trạng thái đợt gọi món.'));
    } finally {
      setUpdatingBatchId(null);
    }
  };

  const handleUpdatePickupStatus = async (
    pickupOrderId: string,
    nextStatus: KitchenPickupTransitionStatus,
  ) => {
    setUpdatingPickupId(pickupOrderId);
    try {
      await kitchenService.updatePickupOrderStatus(pickupOrderId, nextStatus);
      toast.success('Đã cập nhật tiến độ đơn mang về!');
      await fetchQueue(false);
    } catch (err: unknown) {
      toast.error(getErrorMsg(err, 'Không thể cập nhật đơn mang về.'));
    } finally {
      setUpdatingPickupId(null);
    }
  };

  const matchedBranch = branches.find((b) => b.id === effectiveBranchId);
  const activeBranchName = resolveActiveBranchName(
    matchedBranch?.name,
    user?.branch?.name,
    branchesLoading,
  );
  const socketStatusMeta = getSocketStatusMeta(socketStatus);

  return (
    <div className="min-h-full p-4 sm:p-6 space-y-5 bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-white transition-colors">
      {/* Page Header & Quick Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
              <ChefHat className="text-primary shrink-0" size={24} />
              <span>Màn hình Bếp</span>
            </h1>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${socketStatusMeta.badgeCls}`}
            >
              {socketStatus === 'connected' ? (
                <Wifi size={12} aria-hidden="true" />
              ) : (
                <WifiOff size={12} aria-hidden="true" />
              )}
              {socketStatusMeta.label}
            </span>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 truncate flex items-center gap-1.5">
            <Building2 size={15} className="text-primary shrink-0" />
            <span>{activeBranchName}</span>
            {user?.fullName && <span>• {user.fullName}</span>}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {needsBranchSelector && branches.length > 0 && (
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              aria-label="Chọn chi nhánh cho bếp"
              className="w-full sm:w-auto max-w-full px-3 py-2 text-sm font-semibold rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-gray-100 outline-none focus:border-primary cursor-pointer shadow-2xs"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Đổi giao diện Sáng/Tối"
            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800 text-sm font-semibold text-gray-700 dark:text-gray-200 inline-flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
          >
            {isDark ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-slate-600" />}
            <span>{isDark ? 'Chế độ sáng' : 'Chế độ tối'}</span>
          </button>

          <button
            type="button"
            onClick={() => fetchQueue(false)}
            disabled={refreshing || loading}
            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800 disabled:opacity-60 text-sm font-semibold text-gray-700 dark:text-gray-200 inline-flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin text-primary' : ''} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      <RealtimeStatusBanner
        message="Mất kết nối thời gian thực với máy chủ. Đơn mới từ bàn và đơn mang về sẽ không tự động cập nhật — hệ thống đang thử kết nối lại."
        onRefresh={() => fetchQueue(false)}
        className="rounded-2xl border"
      />

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs space-y-1">
          <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
            Tổng món/đơn đang xử lý
          </span>
          <p className="text-2xl font-extrabold text-gray-900 dark:text-white">
            {summary.totalActive}
          </p>
          <span className="text-xs text-gray-500 dark:text-gray-400">Tại bàn &amp; Mang về</span>
        </div>

        <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 shadow-xs space-y-1">
          <span className="text-sm font-semibold text-blue-700 dark:text-blue-400 flex items-center gap-1">
            <Clock size={15} /> Chờ làm (QUEUED)
          </span>
          <p className="text-2xl font-extrabold text-blue-700 dark:text-blue-300">
            {summary.queuedCount}
          </p>
          <span className="text-xs text-blue-600/80 dark:text-blue-400/80">Món mới gửi xuống</span>
        </div>

        <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 shadow-xs space-y-1">
          <span className="text-sm font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1">
            <Flame size={15} /> Đang nấu (PREPARING)
          </span>
          <p className="text-2xl font-extrabold text-amber-700 dark:text-amber-300">
            {summary.preparingCount}
          </p>
          <span className="text-xs text-amber-600/80 dark:text-amber-400/80">Đầu bếp đang chế biến</span>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 shadow-xs space-y-1">
          <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
            <BellRing size={15} /> Đã xong (READY)
          </span>
          <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
            {summary.readyCount}
          </p>
          <span className="text-xs text-emerald-600/80 dark:text-emerald-400/80">Chờ phục vụ / khách nhận</span>
        </div>
      </div>

      {/* Source & Status Filter Toolbar */}
      <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        {/* Source Filter */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { value: 'ALL', label: 'Tất cả nguồn', icon: null },
              { value: 'DINE_IN', label: `Tại bàn (${dineInBatches.length})`, icon: <Utensils size={15} /> },
              { value: 'PICKUP', label: `Mang về (${filteredPickupOrders.length})`, icon: <ShoppingBag size={15} /> },
            ] as { value: KitchenSourceFilter; label: string; icon: React.ReactNode }[]
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setSourceFilter(opt.value)}
              className={`px-3 py-1.5 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                sourceFilter === opt.value
                  ? 'bg-primary text-white shadow-xs'
                  : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700'
              }`}
            >
              {opt.icon}
              <span>{opt.label}</span>
            </button>
          ))}
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { value: 'ALL', label: 'Mọi tiến độ' },
              { value: 'QUEUED', label: 'Chờ làm' },
              { value: 'PREPARING', label: 'Đang nấu' },
              { value: 'READY', label: 'Đã xong' },
            ] as { value: KitchenStatusFilter; label: string }[]
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              className={`px-3 py-1.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                statusFilter === opt.value
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                  : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Queue Content */}
      <KitchenQueueContent
        loading={loading}
        errorMsg={errorMsg}
        displayedBatches={displayedBatches}
        filteredPickupOrders={filteredPickupOrders}
        nowMs={nowMs}
        updatingItemId={updatingItemId}
        updatingBatchId={updatingBatchId}
        updatingPickupId={updatingPickupId}
        onRetry={() => fetchQueue(true)}
        onUpdateItemStatus={handleUpdateItemStatus}
        onRequestCancelItem={(item, batchLabel) => {
          setCancelTarget({ item, batchLabel });
          setCancelReason(CANCEL_PRESETS[0]);
        }}
        onUpdateBatchStatus={handleUpdateBatchStatus}
        onUpdatePickupStatus={handleUpdatePickupStatus}
      />

      {/* Cancel Item Reason Modal */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => !cancellingItem && setCancelTarget(null)}
        title="Báo hết / Hủy món"
        subtitle={
          cancelTarget
            ? `${cancelTarget.batchLabel} • ${cancelTarget.item.quantity}x ${cancelTarget.item.menuItem?.name}`
            : ''
        }
        size="md"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Chọn nhanh lý do:
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CANCEL_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCancelReason(preset)}
                  className={`px-2.5 py-1 rounded-lg text-sm font-medium border cursor-pointer ${
                    cancelReason === preset
                      ? 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-800 text-red-700 dark:text-red-300'
                      : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Lý do cụ thể (hiển thị cho bàn &amp; thu ngân):
            </label>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Nhập lý do hủy món..."
              className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 text-gray-900 dark:text-white outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={cancellingItem}
              onClick={() => setCancelTarget(null)}
              className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-200 text-sm font-semibold cursor-pointer"
            >
              Quay lại
            </button>
            <button
              type="button"
              disabled={cancellingItem}
              onClick={handleConfirmCancelItem}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
            >
              {cancellingItem ? 'Đang xử lý...' : 'Xác nhận hủy món'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
export default KitchenDashboard;
