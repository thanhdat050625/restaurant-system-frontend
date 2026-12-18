import React, { useState, useEffect, useCallback } from 'react';
import { ShoppingBag, Search, RefreshCw, Clock, Eye, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  pickupOrderService,
  extractPickupOrdersPage,
} from '../../../services/pickupOrderService';
import { branchService } from '../../../services/admin/branchService';
import {
  IPickupOrder,
  IQueryPickupOrderParams,
  PickupOrderStatus,
} from '../../../types/pickup-order.type';
import { IBranch } from '../../../types/admin/branch.type';
import { PaginationMeta } from '../../../types/api-response.type';
import Pagination from '../../../components/common/Pagination';
import { formatPrice } from '../../../utils/helpers';
import { socketService } from '../../../services/socketService';
import { useAuth } from '../../../features/auth/AuthContext';
import {
  PICKUP_NEXT_ACTIONS,
  PICKUP_STATUS_CONFIG,
} from '../../../components/pickup-orders/pickupOrderHelpers';
import { usePickupOrderWorkflow } from '../../../components/pickup-orders/usePickupOrderWorkflow';
import PickupOrderHeaderActions from '../../../components/pickup-orders/PickupOrderHeaderActions';
import PickupOrderModals from '../../../components/pickup-orders/PickupOrderModals';

export const AdminPickupOrders: React.FC = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<IPickupOrder[]>([]);
  const [branches, setBranches] = useState<IBranch[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [search, setSearch] = useState<string>('');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<PickupOrderStatus | 'ALL'>('ALL');

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const res = await branchService.getBranches({ limit: 100 });
        setBranches(Array.isArray(res?.data) ? res.data : []);
      } catch {
        setBranches([]);
      }
    };
    fetchBranches();
  }, []);

  const fetchOrders = useCallback(
    async (showSpinner = true) => {
      try {
        if (showSpinner) setLoading(true);
        const params: IQueryPickupOrderParams = { page, limit };
        if (search.trim()) params.search = search.trim();
        if (selectedBranchId !== 'ALL') params.branchId = selectedBranchId;
        if (statusFilter !== 'ALL') params.status = statusFilter;

        const res = await pickupOrderService.getPickupOrders(params);
        const { items, meta: resMeta } = extractPickupOrdersPage(res);

        setOrders(items);
        setMeta(resMeta);
      } catch {
        setOrders([]);
        setMeta(null);
      } finally {
        if (showSpinner) setLoading(false);
      }
    },
    [page, limit, search, selectedBranchId, statusFilter],
  );

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const workflow = usePickupOrderWorkflow({
    orders,
    loading,
    cancelReason: 'Quản trị viên hủy đơn',
    verifyErrorFallback: 'Không tìm thấy đơn hàng với mã này.',
    onRefresh: () => fetchOrders(false),
    onOrderDeepLinked: (found) => {
      if (found.branchId && selectedBranchId !== 'ALL' && selectedBranchId !== found.branchId) {
        setSelectedBranchId(found.branchId);
      }
      setStatusFilter('ALL');
      setSearch('');
    },
  });

  useEffect(() => {
    socketService.connect(user?.id);
    socketService.joinAdmin();
    if (selectedBranchId !== 'ALL') {
      socketService.joinBranch(selectedBranchId);
    }

    const handleNewOrder = (order?: Partial<IPickupOrder>) => {
      toast.success(
        order?.orderCode
          ? `Có đơn mang về mới: ${order.orderCode}!`
          : 'Có đơn đặt món mang về mới!',
      );
      fetchOrders(false);
    };

    const handleStatusChanged = () => {
      fetchOrders(false);
    };

    socketService.on('pickupOrder:created', handleNewOrder);
    socketService.on('pickupOrder:statusChanged', handleStatusChanged);

    return () => {
      socketService.off('pickupOrder:created', handleNewOrder);
      socketService.off('pickupOrder:statusChanged', handleStatusChanged);
      if (selectedBranchId !== 'ALL') {
        socketService.leaveBranch(selectedBranchId);
      }
      socketService.leaveAdmin();
    };
  }, [user, selectedBranchId, fetchOrders]);

  const totalRevenue = orders
    .filter((o) => o.status === 'COMPLETED')
    .reduce((sum, o) => sum + Number(o.totalAmount), 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <ShoppingBag className="text-primary" size={24} />
            <span>Quản Lý Đơn Mang Về Toàn Chuỗi</span>
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Theo dõi, tra cứu và kiểm soát tình hình đặt món mang về ghé lấy tại các chi nhánh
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

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-sm space-y-1">
          <span className="text-sm text-gray-500 dark:text-gray-400 font-medium">
            Tổng số đơn (trang hiện tại)
          </span>
          <p className="text-2xl font-extrabold text-gray-800 dark:text-gray-100">{orders.length}</p>
          <span className="text-xs text-gray-400">
            Tổng toàn hệ thống: {meta ? meta.totalItems : 0}
          </span>
        </div>

        <div className="p-4 bg-blue-50/50 dark:bg-blue-950/30 rounded-2xl border border-blue-200 dark:border-blue-900/40 shadow-sm space-y-1">
          <span className="text-sm text-blue-700 dark:text-blue-400 font-medium">Đang xử lý</span>
          <p className="text-2xl font-extrabold text-blue-700 dark:text-blue-300">
            {orders.filter((o) => ['PENDING', 'CONFIRMED', 'PREPARING'].includes(o.status)).length}
          </p>
          <span className="text-xs text-blue-600 dark:text-blue-400">Chờ nhận &amp; đang làm</span>
        </div>

        <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-900/40 shadow-sm space-y-1">
          <span className="text-sm text-emerald-700 dark:text-emerald-400 font-medium">
            Đã giao thành công
          </span>
          <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
            {orders.filter((o) => o.status === 'COMPLETED').length}
          </p>
          <span className="text-xs text-emerald-600 dark:text-emerald-400">Khách đã nhận món</span>
        </div>

        <div className="p-4 bg-primary/5 dark:bg-primary/10 rounded-2xl border border-primary/20 dark:border-primary/30 shadow-sm space-y-1">
          <span className="text-sm text-primary font-medium">Doanh thu hoàn tất</span>
          <p className="text-2xl font-extrabold text-primary">{formatPrice(totalRevenue)}</p>
          <span className="text-xs text-gray-500 dark:text-gray-400">Từ các đơn COMPLETED</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm theo mã đơn (PU-...), tên khách hoặc số điện thoại..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 text-sm bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-gray-100 placeholder-gray-400 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedBranchId}
            onChange={(e) => {
              setSelectedBranchId(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl font-medium text-gray-700 dark:text-gray-200 outline-none focus:border-primary"
          >
            <option value="ALL">Tất cả chi nhánh</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as PickupOrderStatus | 'ALL');
              setPage(1);
            }}
            className="px-3 py-2 text-sm bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl font-medium text-gray-700 dark:text-gray-200 outline-none focus:border-primary"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="PENDING">Chờ duyệt</option>
            <option value="CONFIRMED">Đã nhận đơn</option>
            <option value="PREPARING">Bếp đang làm</option>
            <option value="READY">Sẵn sàng lấy</option>
            <option value="COMPLETED">Đã giao</option>
            <option value="CANCELLED">Đã hủy</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50/80 dark:bg-slate-900/60 text-xs text-gray-500 dark:text-gray-400 font-semibold border-b border-gray-100 dark:border-slate-700">
              <tr>
                <th className="p-3.5">MÃ ĐƠN</th>
                <th className="p-3.5">KHÁCH HÀNG</th>
                <th className="p-3.5">CHI NHÁNH</th>
                <th className="p-3.5">GIỜ HẸN LẤY</th>
                <th className="p-3.5">TỔNG TIỀN</th>
                <th className="p-3.5">TRẠNG THÁI</th>
                <th className="p-3.5 text-right">THAO TÁC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-700/60">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-400 dark:text-gray-500">
                    <RefreshCw size={20} className="animate-spin inline mr-2 text-primary" />
                    Đang tải danh sách đơn mang về...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-400 dark:text-gray-500">
                    Không tìm thấy đơn hàng mang về nào.
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const isUpdating = workflow.updatingOrderId === order.id;
                  const statusBadge = PICKUP_STATUS_CONFIG[order.status];
                  const nextAction = PICKUP_NEXT_ACTIONS[order.status];
                  const NextIcon = nextAction?.icon;

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-gray-50/60 dark:hover:bg-slate-700/40 transition-colors"
                    >
                      <td className="p-3.5 font-bold font-mono text-primary text-sm">
                        {order.orderCode}
                      </td>
                      <td className="p-3.5">
                        <p className="font-bold text-gray-800 dark:text-gray-100">{order.customerName}</p>
                        <p className="text-xs text-gray-400 font-mono">{order.customerPhone}</p>
                      </td>
                      <td className="p-3.5 text-gray-600 dark:text-gray-300 font-medium">
                        {order.branch ? order.branch.name : '—'}
                      </td>
                      <td className="p-3.5 text-gray-600 dark:text-gray-300">
                        <div className="flex items-center gap-1 font-semibold text-gray-800 dark:text-gray-100">
                          <Clock size={14} className="text-gray-400" />
                          <span>{order.pickupTime}</span>
                        </div>
                        <span className="text-xs text-gray-400">
                          {new Date(order.pickupDate).toLocaleDateString('vi-VN')}
                        </span>
                      </td>
                      <td className="p-3.5 font-bold text-gray-800 dark:text-gray-100">
                        {formatPrice(Number(order.totalAmount))}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold inline-block border ${
                            statusBadge
                              ? statusBadge.badge
                              : 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-slate-800 dark:text-gray-300 dark:border-slate-700'
                          }`}
                        >
                          {statusBadge ? statusBadge.label : order.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {nextAction && NextIcon && (
                            <button
                              type="button"
                              onClick={() => workflow.handleUpdateStatus(order.id, nextAction.nextStatus)}
                              disabled={isUpdating}
                              className={`px-2.5 py-1.5 font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50 ${nextAction.tableClassName}`}
                              title={nextAction.tableTitle}
                            >
                              <NextIcon size={13} />
                              <span>{nextAction.tableLabel}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => workflow.setSelectedOrder(order)}
                            className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-gray-200 rounded-lg font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Eye size={13} />
                            <span>Xem</span>
                          </button>

                          {['PENDING', 'CONFIRMED', 'PREPARING'].includes(order.status) && (
                            <button
                              type="button"
                              onClick={() => workflow.setCancelOrderTarget(order)}
                              className="px-2 py-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg font-medium inline-flex items-center gap-0.5 cursor-pointer transition-colors"
                              title="Hủy đơn hàng"
                            >
                              <XCircle size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {meta && meta.totalPages > 1 && (
          <div className="p-4 border-t border-gray-100 dark:border-slate-700">
            <Pagination
              meta={meta}
              onPageChange={setPage}
              onLimitChange={(l) => {
                setLimit(l);
                setPage(1);
              }}
            />
          </div>
        )}
      </div>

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
        allowStatusControl
        updatingOrderId={workflow.updatingOrderId}
        onUpdateStatus={workflow.handleUpdateStatus}
        onRequestCancel={workflow.setCancelOrderTarget}
      />
    </div>
  );
};

export default AdminPickupOrders;
