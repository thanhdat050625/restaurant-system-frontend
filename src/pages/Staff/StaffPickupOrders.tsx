import React, { useState, useEffect, useCallback } from 'react';
import { ShoppingBag, Search, Clock, Building2, Banknote } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import {
  pickupOrderService,
  extractPickupOrdersPage,
} from '../../services/pickupOrderService';
import { socketService } from '../../services/socketService';
import { IPickupOrder } from '../../types/pickup-order.type';
import { formatPrice } from '../../utils/helpers';
import {
  getPickupPaymentState,
  PICKUP_NEXT_ACTIONS,
  PICKUP_STATUS_CONFIG,
} from '../../components/pickup-orders/pickupOrderHelpers';
import { usePickupOrderWorkflow } from '../../components/pickup-orders/usePickupOrderWorkflow';
import PickupOrderHeaderActions from '../../components/pickup-orders/PickupOrderHeaderActions';
import PickupOrderModals from '../../components/pickup-orders/PickupOrderModals';

const STAFF_FILTER_TABS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'PENDING', label: 'Chờ duyệt' },
  { id: 'CONFIRMED', label: 'Đã nhận' },
  { id: 'PREPARING', label: 'Đang nấu' },
  { id: 'READY', label: 'Sẵn sàng lấy' },
  { id: 'COMPLETED', label: 'Đã giao' },
];

export const StaffPickupOrders: React.FC = () => {
  const { user } = useAuth();
  const branchId = user?.branchId ? user.branchId : user?.branch?.id;

  const [orders, setOrders] = useState<IPickupOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchOrders = useCallback(
    async (showSpinner = false) => {
      if (!branchId) return;
      if (showSpinner) setLoading(true);
      try {
        const res = await pickupOrderService.getPickupOrders({
          branchId,
          limit: 100,
        });
        const { items } = extractPickupOrdersPage(res);
        setOrders(items);
      } catch {
        setOrders([]);
      } finally {
        if (showSpinner) setLoading(false);
      }
    },
    [branchId],
  );

  useEffect(() => {
    fetchOrders(true);
  }, [fetchOrders]);

  const workflow = usePickupOrderWorkflow({
    orders,
    loading,
    waitForLoading: Boolean(branchId),
    verifyErrorFallback: 'Mã nhận hàng không đúng hoặc không thuộc chi nhánh.',
    onRefresh: () => fetchOrders(false),
    onOrderDeepLinked: () => {
      setStatusFilter('ALL');
      setSearchTerm('');
    },
  });

  useEffect(() => {
    if (!branchId) return;

    socketService.connect(user?.id);
    socketService.joinBranch(branchId);

    const handleRefresh = () => {
      fetchOrders(false);
    };

    socketService.on('pickupOrder:created', handleRefresh);
    socketService.on('pickupOrder:statusChanged', handleRefresh);
    window.addEventListener('foodhub:notification', handleRefresh);

    return () => {
      socketService.off('pickupOrder:created', handleRefresh);
      socketService.off('pickupOrder:statusChanged', handleRefresh);
      window.removeEventListener('foodhub:notification', handleRefresh);
      socketService.leaveBranch(branchId);
    };
  }, [branchId, user, fetchOrders]);

  if (!branchId) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700">
        <Building2 size={48} className="mx-auto text-gray-400 mb-3" />
        <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">
          Tài khoản chưa được gán chi nhánh
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Vui lòng liên hệ Quản trị viên để phân quyền chi nhánh làm việc cho bạn.
        </p>
      </div>
    );
  }

  const filteredOrders = orders.filter((o) => {
    if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      const matchCode = o.orderCode?.toLowerCase().includes(term);
      const matchName = o.customerName?.toLowerCase().includes(term);
      const matchPhone = o.customerPhone?.includes(term);
      if (!matchCode && !matchName && !matchPhone) return false;
    }
    return true;
  });

  const renderOrdersList = () => {
    if (loading) {
      return (
        <div className="p-12 text-center text-gray-500 dark:text-gray-400 text-sm">
          Đang tải danh sách đơn mang về...
        </div>
      );
    }

    if (filteredOrders.length === 0) {
      return (
        <div className="p-12 text-center bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700">
          <ShoppingBag size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
          <h3 className="text-base font-bold text-gray-700 dark:text-gray-200">Chưa có đơn hàng nào</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Các đơn đặt món mang về của khách sẽ xuất hiện tại đây.
          </p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredOrders.map((order) => {
          const conf = PICKUP_STATUS_CONFIG[order.status];
          const StatusIcon = conf.icon;
          const nextAction = PICKUP_NEXT_ACTIONS[order.status];
          const paymentState = getPickupPaymentState(order);
          const isUpdating = workflow.updatingOrderId === order.id;

          return (
            <div
              key={order.id}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-sm p-5 flex flex-col justify-between gap-4 hover:border-primary/40 transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="font-mono font-bold text-sm text-primary bg-primary/10 px-2.5 py-1 rounded-lg">
                    {order.orderCode}
                  </span>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${conf.cardBg}`}>
                    <StatusIcon size={12} />
                    <span>{conf.label}</span>
                  </span>
                </div>

                <div className="space-y-1 mb-3">
                  <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">{order.customerName}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-mono">{order.customerPhone}</p>
                  <div className="flex items-center gap-1.5 text-sm text-amber-800 dark:text-amber-300 font-semibold bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1.5 rounded-xl border border-amber-200/80 dark:border-amber-800/60">
                    <Clock size={14} className="text-amber-600 dark:text-amber-400" />
                    <span>
                      Hẹn lấy: {order.pickupTime} ({new Date(order.pickupDate).toLocaleDateString('vi-VN')})
                    </span>
                  </div>
                </div>

                <div className="space-y-1 pt-2 border-t border-gray-100 dark:border-slate-700/60 text-sm">
                  {(order.items ?? []).slice(0, 3).map((item) => (
                    <div key={item.id} className="flex justify-between text-gray-600 dark:text-gray-300">
                      <span>
                        {item.quantity}x {item.menuItem ? item.menuItem.name : '—'}
                      </span>
                      <span className="font-medium text-gray-800 dark:text-gray-100">
                        {formatPrice(Number(item.subtotal))}
                      </span>
                    </div>
                  ))}
                  {(order.items?.length ?? 0) > 3 && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 italic">
                      + {(order.items?.length ?? 0) - 3} món khác...
                    </p>
                  )}
                </div>

                <div className="mt-3 pt-2 border-t border-gray-100 dark:border-slate-700/60 flex justify-between items-center gap-2 text-sm">
                  <span
                    className={`px-2 py-0.5 rounded-lg text-xs font-semibold border ${paymentState.badgeClass}`}
                  >
                    {paymentState.label}
                  </span>
                  <span className="font-extrabold text-base text-primary">
                    {formatPrice(Number(order.totalAmount))}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-gray-100 dark:border-slate-700/60 space-y-2">
                {paymentState.canConfirmCash && (
                  <button
                    type="button"
                    disabled={workflow.isConfirmingPayment}
                    onClick={() => workflow.setConfirmPaymentTarget(order)}
                    className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Banknote size={15} />
                    <span>Thu tiền mặt (COD)</span>
                  </button>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => workflow.setSelectedOrder(order)}
                    className="flex-1 py-2 px-3 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 text-sm font-medium rounded-xl transition-colors cursor-pointer"
                  >
                    Chi tiết
                  </button>

                  {nextAction && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => workflow.handleUpdateStatus(order.id, nextAction.nextStatus)}
                      className={`flex-1 py-2 px-3 text-sm font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50 ${nextAction.cardClassName}`}
                    >
                      {nextAction.cardLabel}
                    </button>
                  )}

                  {(order.status === 'PENDING' || order.status === 'CONFIRMED') && (
                    <button
                      type="button"
                      onClick={() => workflow.setCancelOrderTarget(order)}
                      className="py-2 px-2.5 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl text-sm font-medium transition-colors cursor-pointer"
                      title="Hủy đơn"
                    >
                      Hủy
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-full p-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <ShoppingBag className="text-primary" size={22} />
            <span>Quản Lý Đơn Mang Về</span>
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Theo dõi danh sách khách đặt món trước và hẹn giờ ghé lấy tại chi nhánh
          </p>
        </div>

        <PickupOrderHeaderActions
          verifyCodeInput={workflow.verifyCodeInput}
          isVerifying={workflow.isVerifying}
          loading={loading}
          onVerifyCodeChange={workflow.setVerifyCodeInput}
          onVerifySubmit={() => workflow.handleVerifyCode()}
          onOpenScanner={() => workflow.setIsScanModalOpen(true)}
          onRefresh={() => fetchOrders(true)}
        />
      </div>

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-sm">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm theo mã đơn (PU-...), tên khách hoặc số điện thoại..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-gray-100 placeholder-gray-400 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {STAFF_FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      {renderOrdersList()}

      <PickupOrderModals
        selectedOrder={workflow.selectedOrder}
        onCloseDetail={() => workflow.setSelectedOrder(null)}
        cancelOrderTarget={workflow.cancelOrderTarget}
        onCloseCancel={() => workflow.setCancelOrderTarget(null)}
        onConfirmCancel={workflow.handleConfirmCancel}
        isCancelling={workflow.isCancelling}
        isScanModalOpen={workflow.isScanModalOpen}
        onCloseScanner={() => workflow.setIsScanModalOpen(false)}
        onScanSuccess={(code) => workflow.handleVerifyCode(code)}
        confirmPaymentTarget={workflow.confirmPaymentTarget}
        onCloseConfirmPayment={() => workflow.setConfirmPaymentTarget(null)}
        onConfirmCashPayment={workflow.handleConfirmCashPayment}
        isConfirmingPayment={workflow.isConfirmingPayment}
        onRequestConfirmCashPayment={(order) => workflow.setConfirmPaymentTarget(order)}
      />
    </div>
  );
};

export default StaffPickupOrders;
