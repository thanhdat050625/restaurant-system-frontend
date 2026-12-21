import React, { Suspense, lazy } from 'react';
import { AlertCircle, Banknote, XCircle } from 'lucide-react';
import { IPickupOrder, PickupOrderStatus } from '../../types/pickup-order.type';
import { formatPrice } from '../../utils/helpers';
import Modal from '../ui/Modal';
import ConfirmModal from '../ui/ConfirmModal';
import {
  getPickupPaymentState,
  PICKUP_NEXT_ACTIONS,
  PICKUP_STATUS_CONFIG,
} from './pickupOrderHelpers';

const QrScannerModal = lazy(() => import('../common/QrScannerModal'));

interface PickupOrderModalsProps {
  selectedOrder: IPickupOrder | null;
  onCloseDetail: () => void;
  cancelOrderTarget: IPickupOrder | null;
  onCloseCancel: () => void;
  onConfirmCancel: () => void;
  isCancelling: boolean;
  isScanModalOpen: boolean;
  onCloseScanner: () => void;
  onScanSuccess: (code: string) => void;
  allowStatusControl?: boolean;
  updatingOrderId?: string | null;
  onUpdateStatus?: (orderId: string, status: PickupOrderStatus) => void;
  onRequestCancel?: (order: IPickupOrder) => void;
  confirmPaymentTarget?: IPickupOrder | null;
  onCloseConfirmPayment?: () => void;
  onConfirmCashPayment?: () => void;
  isConfirmingPayment?: boolean;
  onRequestConfirmCashPayment?: (order: IPickupOrder) => void;
}

const PickupOrderModals: React.FC<PickupOrderModalsProps> = ({
  selectedOrder,
  onCloseDetail,
  cancelOrderTarget,
  onCloseCancel,
  onConfirmCancel,
  isCancelling,
  isScanModalOpen,
  onCloseScanner,
  onScanSuccess,
  allowStatusControl = false,
  updatingOrderId = null,
  onUpdateStatus,
  onRequestCancel,
  confirmPaymentTarget = null,
  onCloseConfirmPayment,
  onConfirmCashPayment,
  isConfirmingPayment = false,
  onRequestConfirmCashPayment,
}) => {
  const statusMeta = selectedOrder ? PICKUP_STATUS_CONFIG[selectedOrder.status] : undefined;
  const nextAction = selectedOrder ? PICKUP_NEXT_ACTIONS[selectedOrder.status] : undefined;
  const NextActionIcon = nextAction?.icon;
  const paymentState = selectedOrder ? getPickupPaymentState(selectedOrder) : null;

  return (
    <>
      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={onCloseDetail}
        title={`Chi tiết đơn mang về #${selectedOrder?.orderCode ?? ''}`}
      >
        {selectedOrder && (
          <div className="space-y-4 text-sm">
            <div className="flex justify-between items-start p-3.5 bg-gray-50 dark:bg-slate-800/80 border border-gray-200/70 dark:border-slate-700 rounded-xl">
              <div>
                <p className="font-bold text-base text-gray-800 dark:text-gray-100">
                  {selectedOrder.customerName}
                </p>
                <p className="text-gray-500 dark:text-gray-400 font-mono text-sm">
                  {selectedOrder.customerPhone}
                </p>
                {selectedOrder.customerEmail && (
                  <p className="text-gray-400 text-xs">{selectedOrder.customerEmail}</p>
                )}
              </div>
              <div className="text-right">
                {allowStatusControl && selectedOrder.branch?.name ? (
                  <span className="font-bold text-gray-800 dark:text-gray-100 text-sm">
                    {selectedOrder.branch.name}
                  </span>
                ) : (
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold ${statusMeta?.cardBg ?? ''}`}
                  >
                    {statusMeta?.label ?? selectedOrder.status}
                  </span>
                )}
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Giờ hẹn: <strong>{selectedOrder.pickupTime}</strong> —{' '}
                  {new Date(selectedOrder.pickupDate).toLocaleDateString('vi-VN')}
                </p>
              </div>
            </div>

            {selectedOrder.specialNotes && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900/40 text-amber-900 dark:text-amber-300">
                <span className="font-bold">Ghi chú của khách:</span> &quot;{selectedOrder.specialNotes}&quot;
              </div>
            )}

            {selectedOrder.status === 'CANCELLED' && selectedOrder.cancelledReason && (
              <div className="p-3 bg-red-50 dark:bg-red-950/30 rounded-xl border border-red-200 dark:border-red-900/40 text-red-900 dark:text-red-300 flex items-start gap-2">
                <AlertCircle size={15} className="text-red-500 dark:text-red-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Lý do hủy đơn:</span> {selectedOrder.cancelledReason}
                </div>
              </div>
            )}

            {allowStatusControl && onUpdateStatus && (
              <div className="p-4 bg-gradient-to-r from-gray-50 to-amber-50/30 dark:from-slate-800 dark:to-amber-950/20 rounded-xl border border-gray-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-800 dark:text-gray-100">
                    Cập nhật trạng thái đơn hàng:
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold border ${
                      statusMeta?.badge ??
                      'bg-gray-100 text-gray-800 border-gray-200 dark:bg-slate-800 dark:text-gray-300 dark:border-slate-700'
                    }`}
                  >
                    {statusMeta?.label ?? selectedOrder.status}
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {nextAction && NextActionIcon && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(selectedOrder.id, nextAction.nextStatus)}
                      disabled={updatingOrderId === selectedOrder.id}
                      className={`px-3.5 py-2 font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${nextAction.modalClassName}`}
                    >
                      <NextActionIcon size={14} />
                      <span>{nextAction.modalLabel}</span>
                    </button>
                  )}

                  {onRequestCancel &&
                    ['PENDING', 'CONFIRMED', 'PREPARING'].includes(selectedOrder.status) && (
                      <button
                        type="button"
                        onClick={() => onRequestCancel(selectedOrder)}
                        className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-950/50 dark:hover:bg-red-900/60 dark:text-red-300 font-bold rounded-xl flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <XCircle size={14} />
                        <span>Hủy đơn</span>
                      </button>
                    )}
                </div>

                <div className="pt-2 border-t border-gray-200/60 dark:border-slate-700 flex items-center justify-between gap-2">
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                    Chuyển trực tiếp trạng thái:
                  </span>
                  <select
                    value={selectedOrder.status}
                    onChange={(e) =>
                      onUpdateStatus(selectedOrder.id, e.target.value as PickupOrderStatus)
                    }
                    disabled={updatingOrderId === selectedOrder.id}
                    className="px-2.5 py-1 text-sm bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg font-semibold text-gray-700 dark:text-gray-200 outline-none focus:ring-1 focus:ring-primary cursor-pointer disabled:opacity-50"
                  >
                    <option value="PENDING">Chờ duyệt (PENDING)</option>
                    <option value="CONFIRMED">Đã nhận đơn (CONFIRMED)</option>
                    <option value="PREPARING">Bếp đang làm (PREPARING)</option>
                    <option value="READY">Sẵn sàng lấy (READY)</option>
                    <option value="COMPLETED">Đã giao thành công (COMPLETED)</option>
                    <option value="CANCELLED">Đã hủy (CANCELLED)</option>
                  </select>
                </div>
              </div>
            )}

            <div>
              <h4 className="font-bold text-gray-700 dark:text-gray-200 mb-2">
                Danh sách món đã đặt ({selectedOrder.items?.length ?? 0}):
              </h4>
              <div className="divide-y divide-gray-100 dark:divide-slate-700 border border-gray-100 dark:border-slate-700 rounded-xl overflow-hidden">
                {(selectedOrder.items ?? []).map((item) => (
                  <div key={item.id} className="p-3 flex justify-between items-center">
                    <div>
                      <p className="font-semibold text-gray-800 dark:text-gray-100">
                        {item.quantity}x {item.menuItem ? item.menuItem.name : '—'}
                      </p>
                      {item.note && (
                        <p className="text-xs text-gray-400 italic">&quot;{item.note}&quot;</p>
                      )}
                    </div>
                    <span className="font-bold text-gray-700 dark:text-gray-200">
                      {formatPrice(Number(item.subtotal))}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 space-y-3 border-t border-gray-100 dark:border-slate-700">
              <div className="flex justify-between items-center text-base font-bold text-gray-800 dark:text-gray-100">
                <span>Tổng cộng:</span>
                <span className="text-primary text-lg">
                  {formatPrice(Number(selectedOrder.totalAmount))}
                </span>
              </div>

              {paymentState && (
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200/70 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <span className="text-xs text-gray-500 dark:text-gray-400 block">
                      Trạng thái thanh toán
                    </span>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-semibold border ${paymentState.badgeClass}`}
                    >
                      {paymentState.label}
                    </span>
                  </div>

                  {paymentState.canConfirmCash && onRequestConfirmCashPayment && (
                    <button
                      type="button"
                      disabled={isConfirmingPayment}
                      onClick={() => onRequestConfirmCashPayment(selectedOrder)}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Banknote size={15} />
                      <span>Xác nhận thu tiền mặt</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={onCloseDetail}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-gray-200 text-sm font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(cancelOrderTarget)}
        title="Xác nhận hủy đơn hàng mang về"
        message={`Bạn có chắc chắn muốn hủy đơn #${cancelOrderTarget?.orderCode ?? ''} của khách ${cancelOrderTarget?.customerName ?? ''}?`}
        confirmText="Hủy đơn"
        cancelText="Đóng"
        type="danger"
        isLoading={isCancelling}
        onConfirm={onConfirmCancel}
        onClose={onCloseCancel}
      />

      {onCloseConfirmPayment && onConfirmCashPayment && (
        <ConfirmModal
          isOpen={Boolean(confirmPaymentTarget)}
          title="Xác nhận đã thu tiền mặt (COD)"
          message={`Xác nhận đã thu đủ ${formatPrice(Number(confirmPaymentTarget?.totalAmount ?? 0))} tiền mặt cho đơn mang về #${confirmPaymentTarget?.orderCode ?? ''} của khách ${confirmPaymentTarget?.customerName ?? ''}?`}
          confirmText="Xác nhận đã thu"
          cancelText="Đóng"
          type="warning"
          isLoading={isConfirmingPayment}
          onConfirm={onConfirmCashPayment}
          onClose={onCloseConfirmPayment}
        />
      )}

      {isScanModalOpen && (
        <Suspense fallback={null}>
          <QrScannerModal
            isOpen={isScanModalOpen}
            onClose={onCloseScanner}
            onScanSuccess={onScanSuccess}
            title="Quét mã QR nhận món của khách hàng"
          />
        </Suspense>
      )}
    </>
  );
};

export default PickupOrderModals;
