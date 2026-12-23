import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Printer,
  RefreshCw,
  QrCode,
  ExternalLink,
  UtensilsCrossed,
  Clock,
  MapPin,
  User,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../../../components/ui/Modal';
import { PaymentProviderLogo } from '../../../components/common/PaymentProviderLogo';
import {
  IBillItem,
  IBillUnservedSummary,
  IReservation,
  IReservationBill,
} from '../../../types/reservation.type';
import { KitchenItemStatus } from '../../../types/dine-in.type';
import { PaymentProvider } from '../../../types/payment.type';
import { reservationService } from '../../../services/reservationService';
import { kitchenService } from '../../../services/kitchenService';
import { socketService } from '../../../services/socketService';
import { formatPrice } from '../../../utils/helpers';

const BILL_ITEM_STATUS_META: Record<
  Exclude<KitchenItemStatus, 'CANCELLED'>,
  { label: string; cls: string }
> = {
  QUEUED: {
    label: 'Chờ bếp',
    cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
  PREPARING: {
    label: 'Đang nấu',
    cls: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
  },
  READY: {
    label: 'Đã xong · Chờ bưng',
    cls: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
  },
  SERVED: {
    label: 'Đã phục vụ',
    cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  },
};

function computeClientUnservedSummary(bill: IReservationBill): IBillUnservedSummary {
  if (bill.unservedSummary) {
    return bill.unservedSummary;
  }
  let queuedCount = 0;
  let preparingCount = 0;
  let readyCount = 0;
  for (const item of bill.items) {
    if (item.status === 'QUEUED') queuedCount += 1;
    else if (item.status === 'PREPARING') preparingCount += 1;
    else if (item.status === 'READY') readyCount += 1;
  }
  return {
    queuedCount,
    preparingCount,
    readyCount,
    totalUnserved: queuedCount + preparingCount + readyCount,
  };
}

interface ReservationSettlementModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservation: IReservation | null;
  onSettledSuccess?: () => void;
}

interface SettlementInvoiceSummaryProps {
  bill: IReservationBill;
  printAreaRef: React.RefObject<HTMLDivElement | null>;
  cancellingItemId: string | null;
  onCancelQueuedItem: (item: IBillItem) => void;
}

const SettlementInvoiceSummary: React.FC<SettlementInvoiceSummaryProps> = ({
  bill,
  printAreaRef,
  cancellingItemId,
  onCancelQueuedItem,
}) => (
  <div ref={printAreaRef} className="space-y-3">
    <div className="p-3 bg-gray-50 dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
      <div className="space-y-0.5">
        <div className="flex items-center gap-1.5 font-bold text-gray-800 dark:text-gray-100 text-base">
          <User size={16} className="text-primary" />
          <span>{bill.customerName}</span>
          <span className="font-mono text-xs font-normal text-gray-500 dark:text-gray-400">({bill.customerPhone})</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <span className="flex items-center gap-1">
            <Clock size={12} />
            {bill.reservationTime} · {bill.reservationDate.split('T')[0]}
          </span>
          <span>·</span>
          <span className="flex items-center gap-1 text-primary font-semibold">
            <MapPin size={12} />
            {bill.table ? `Bàn ${bill.table.tableNumber} (Tầng ${bill.table.floor})` : 'Chưa xếp bàn'}
          </span>
        </div>
      </div>

      <div className="text-right">
        <span className="font-mono text-xs text-gray-500 dark:text-gray-400 block">Mã hóa đơn</span>
        <span className="font-mono font-bold text-sm text-primary">#{bill.reservationCode}</span>
      </div>
    </div>

    <div className="border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden">
      <div className="px-3.5 py-2 bg-gray-100 dark:bg-slate-700/60 font-bold text-gray-700 dark:text-gray-200 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <UtensilsCrossed size={15} className="text-primary" />
          Bảng kê món ăn phục vụ ({bill.items.length} món)
        </span>
        <span className="text-xs font-normal text-gray-500 dark:text-gray-400">Đơn giá × SL</span>
      </div>

      <div className="divide-y divide-gray-100 dark:divide-slate-700/60 max-h-48 overflow-y-auto custom-scrollbar">
        {bill.items.length === 0 ? (
          <p className="p-3 text-center text-gray-500 dark:text-gray-400 italic">Không có món ăn trong đơn này.</p>
        ) : (
          bill.items.map((item) => {
            const statusMeta =
              item.status && item.status !== 'CANCELLED'
                ? BILL_ITEM_STATUS_META[item.status]
                : null;
            const canQuickCancel = !bill.isSettled && item.status === 'QUEUED';
            return (
              <div key={item.id} className="p-2.5 flex items-center justify-between gap-2 hover:bg-gray-50 dark:hover:bg-slate-700/30">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="font-semibold text-gray-800 dark:text-gray-100 truncate">{item.name}</p>
                    {statusMeta && (
                      <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${statusMeta.cls}`}>
                        {statusMeta.label}
                      </span>
                    )}
                  </div>
                  {item.note && <p className="text-xs text-amber-600 italic truncate">"{item.note}"</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                      {formatPrice(item.unitPrice)} × {item.quantity} ={' '}
                    </span>
                    <span className="font-bold font-mono text-gray-800 dark:text-gray-200">
                      {formatPrice(item.subtotal)}
                    </span>
                  </div>
                  {canQuickCancel && (
                    <button
                      type="button"
                      disabled={cancellingItemId === item.id}
                      onClick={() => onCancelQueuedItem(item)}
                      className="px-2 py-1 rounded-lg text-[11px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      title="Hủy món chưa làm khỏi hóa đơn"
                    >
                      <XCircle size={12} />
                      <span>Hủy món</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>

    <div className="p-3.5 bg-gray-50 dark:bg-slate-800/80 rounded-xl border border-gray-200 dark:border-slate-700 space-y-1.5">
      <div className="flex justify-between items-center text-gray-600 dark:text-gray-300">
        <span>Tổng tiền món ăn:</span>
        <span className="font-bold font-mono text-gray-800 dark:text-gray-100">
          {formatPrice(bill.totalFoodAmount)}
        </span>
      </div>

      {bill.depositAmount > 0 && (
        <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400">
          <span>Tiền cọc món đã cấn trừ:</span>
          <span className="font-bold font-mono">- {formatPrice(bill.depositAmount)}</span>
        </div>
      )}

      {bill.settlementAmount > 0 && (
        <div className="flex justify-between items-center text-blue-600 dark:text-blue-400">
          <span>Đã thanh toán quyết toán:</span>
          <span className="font-bold font-mono">- {formatPrice(bill.settlementAmount)}</span>
        </div>
      )}

      <div className="pt-2 border-t border-gray-200 dark:border-slate-700 flex justify-between items-center text-sm">
        <span className="font-extrabold text-gray-800 dark:text-white">Cần thanh toán còn lại:</span>
        <span className="text-base font-black font-mono text-primary">
          {formatPrice(bill.remainingAmount)}
        </span>
      </div>
    </div>
  </div>
);

interface SettlementUnservedWarningProps {
  summary: IBillUnservedSummary;
  isCancellingAll: boolean;
  confirmUnserved: boolean;
  onCancelAllQueued: () => void;
  onToggleConfirm: (checked: boolean) => void;
}

const SettlementUnservedWarning: React.FC<SettlementUnservedWarningProps> = ({
  summary,
  isCancellingAll,
  confirmUnserved,
  onCancelAllQueued,
  onToggleConfirm,
}) => (
  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 space-y-2.5 text-xs text-amber-900 dark:text-amber-200">
    <div className="flex items-start justify-between gap-2 flex-wrap">
      <div className="flex items-start gap-2 flex-1 min-w-0">
        <AlertTriangle size={16} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold text-sm">
            Còn {summary.totalUnserved} món chưa đánh dấu &quot;Đã phục vụ&quot;
          </p>
          <p className="opacity-90">
            Chờ bếp làm: <strong>{summary.queuedCount}</strong> · Đang nấu:{' '}
            <strong>{summary.preparingCount}</strong> · Đã xong chờ bưng:{' '}
            <strong>{summary.readyCount}</strong>. Kiểm tra lại để tránh thu tiền món khách chưa dùng.
          </p>
        </div>
      </div>

      {summary.queuedCount > 0 && (
        <button
          type="button"
          disabled={isCancellingAll}
          onClick={onCancelAllQueued}
          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50 shrink-0"
        >
          <XCircle size={13} />
          <span>
            {isCancellingAll
              ? 'Đang hủy...'
              : `Hủy tất cả món chưa làm (${summary.queuedCount})`}
          </span>
        </button>
      )}
    </div>

    <label className="flex items-start gap-2 pt-2 border-t border-amber-200 dark:border-amber-800/70 cursor-pointer select-none">
      <input
        type="checkbox"
        checked={confirmUnserved}
        onChange={(e) => onToggleConfirm(e.target.checked)}
        className="mt-0.5 rounded border-amber-400 text-primary focus:ring-primary cursor-pointer"
      />
      <span className="font-medium leading-snug">
        Tôi đã kiểm tra với khách/bếp và xác nhận vẫn tính các món chưa cập nhật &quot;Đã phục vụ&quot; vào hóa đơn này.
      </span>
    </label>
  </div>
);

interface SettlementPaymentSectionProps {
  bill: IReservationBill;
  paymentMethod: PaymentProvider;
  cashNote: string;
  onlinePayUrl: string | null;
  onSelectMethod: (method: PaymentProvider) => void;
  onChangeCashNote: (value: string) => void;
  onPrint: () => void;
}

const SettlementPaymentSection: React.FC<SettlementPaymentSectionProps> = ({
  bill,
  paymentMethod,
  cashNote,
  onlinePayUrl,
  onSelectMethod,
  onChangeCashNote,
  onPrint,
}) => {
  if (bill.isSettled) {
    return (
      <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-3 text-emerald-700 dark:text-emerald-300">
        <div className="flex items-center gap-2">
          <CheckCircle2 size={20} className="shrink-0" />
          <div>
            <p className="font-bold text-sm">Hóa đơn đã được quyết toán hoàn tất</p>
            <p className="text-xs opacity-80">Bàn đã chuyển sang hàng đợi dọn dẹp.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onPrint}
          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Printer size={14} />
          <span>In hóa đơn</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3 pt-1">
      <h4 className="font-bold text-gray-700 dark:text-gray-200 text-sm">Phương thức quyết toán:</h4>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => onSelectMethod('CASH')}
          className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
            paymentMethod === 'CASH'
              ? 'border-primary bg-primary/5 dark:bg-primary/10'
              : 'border-gray-200 dark:border-slate-700 hover:border-gray-300 bg-white dark:bg-slate-800'
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <Banknote size={17} className="text-amber-500" />
            <span className="font-bold text-sm text-gray-800 dark:text-gray-100">Tiền mặt tại quầy</span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">Thu tiền mặt trực tiếp tại bàn hoặc quầy thu ngân.</p>
        </button>

        <button
          type="button"
          onClick={() => onSelectMethod('MOMO')}
          className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
            paymentMethod === 'MOMO'
              ? 'border-primary bg-primary/5 dark:bg-primary/10'
              : 'border-gray-200 dark:border-slate-700 hover:border-gray-300 bg-white dark:bg-slate-800'
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <PaymentProviderLogo provider="MOMO" size="xs" />
            <span className="font-bold text-sm text-gray-800 dark:text-gray-100">Ví MoMo</span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">Tạo mã thanh toán MoMo (hỗ trợ QR, ATM, Thẻ quốc tế).</p>
        </button>

        <button
          type="button"
          onClick={() => onSelectMethod('SEPAY')}
          className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
            paymentMethod === 'SEPAY'
              ? 'border-primary bg-primary/5 dark:bg-primary/10'
              : 'border-gray-200 dark:border-slate-700 hover:border-gray-300 bg-white dark:bg-slate-800'
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <PaymentProviderLogo provider="SEPAY" size="xs" />
            <span className="font-bold text-sm text-gray-800 dark:text-gray-100">SePay</span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">Tạo mã SePay (VietQR ngân hàng, Thẻ).</p>
        </button>
      </div>

      {paymentMethod === 'CASH' && (
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Ghi chú quyết toán (tùy chọn):</label>
          <input
            type="text"
            value={cashNote}
            onChange={(e) => onChangeCashNote(e.target.value)}
            placeholder="VD: Khách đưa 500k, thối 150k..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-gray-800 dark:text-gray-100 focus:outline-none focus:border-primary"
          />
        </div>
      )}

      {onlinePayUrl && (
        <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl space-y-2 text-center">
          <div className="flex items-center justify-center gap-1.5 text-sm font-bold text-primary">
            <QrCode size={16} />
            <span>Mã thanh toán trực tuyến đã sẵn sàng</span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Bấm liên kết bên dưới để mở trang thanh toán hoặc cho khách quét mã:
          </p>
          <div className="pt-1 flex items-center justify-center gap-2">
            <a
              href={onlinePayUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl text-sm font-semibold flex items-center gap-1.5 transition-all shadow-sm"
            >
              <span>Mở cổng thanh toán</span>
              <ExternalLink size={14} />
            </a>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 italic">
            Hệ thống sẽ tự động cập nhật khi khách hoàn tất giao dịch.
          </p>
        </div>
      )}
    </div>
  );
};

const renderSettleSubmitContent = (
  isSubmitting: boolean,
  paymentMethod: PaymentProvider,
  remainingAmount: number,
): React.ReactNode => {
  if (isSubmitting) {
    return (
      <>
        <RefreshCw size={14} className="animate-spin" />
        <span>Đang xử lý...</span>
      </>
    );
  }
  if (paymentMethod === 'CASH') {
    return (
      <>
        <CheckCircle2 size={15} />
        <span>Xác nhận thu {formatPrice(remainingAmount)}</span>
      </>
    );
  }
  return (
    <>
      <QrCode size={15} />
      <span>Tạo mã thanh toán {paymentMethod === 'SEPAY' ? 'SePay' : 'MoMo'}</span>
    </>
  );
};

export const ReservationSettlementModal: React.FC<ReservationSettlementModalProps> = ({
  isOpen,
  onClose,
  reservation,
  onSettledSuccess,
}) => {
  const [bill, setBill] = useState<IReservationBill | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentProvider>('CASH');
  const [cashNote, setCashNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [onlinePayUrl, setOnlinePayUrl] = useState<string | null>(null);
  const [cancellingItemId, setCancellingItemId] = useState<string | null>(null);
  const [isCancellingAllQueued, setIsCancellingAllQueued] = useState(false);
  const [confirmUnserved, setConfirmUnserved] = useState(false);

  const printAreaRef = useRef<HTMLDivElement>(null);

  const loadBill = useCallback(async () => {
    if (!reservation?.id) return;
    setIsLoading(true);
    try {
      const res: any = await reservationService.getBill(reservation.id);
      const data = res?.data?.data || res?.data || res;
      setBill(data);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể tải bảng kê hóa đơn.');
    } finally {
      setIsLoading(false);
    }
  }, [reservation?.id]);

  useEffect(() => {
    if (isOpen && reservation?.id) {
      loadBill();
      setOnlinePayUrl(null);
      setCashNote('');
      setPaymentMethod('CASH');
      setConfirmUnserved(false);
    }
  }, [isOpen, reservation?.id, loadBill]);

  // Lắng nghe sự kiện socket realtime khi thanh toán online thành công hoặc món tại bàn thay đổi
  useEffect(() => {
    if (!isOpen || !reservation?.id) return;

    const handleStatusChanged = (data: { id: string; status: string }) => {
      if (data.id === reservation.id && data.status === 'COMPLETED') {
        toast.success('Hóa đơn đã được thanh toán trực tuyến thành công!');
        setOnlinePayUrl(null);
        loadBill();
        if (onSettledSuccess) onSettledSuccess();
      }
    };

    const handleTableItemsUpdated = () => {
      loadBill();
    };

    socketService.on('reservation:statusChanged', handleStatusChanged);
    socketService.on('table:batch_created', handleTableItemsUpdated);
    socketService.on('table:bill_updated', handleTableItemsUpdated);
    socketService.on('kitchen:item_updated', handleTableItemsUpdated);

    return () => {
      socketService.off('reservation:statusChanged', handleStatusChanged);
      socketService.off('table:batch_created', handleTableItemsUpdated);
      socketService.off('table:bill_updated', handleTableItemsUpdated);
      socketService.off('kitchen:item_updated', handleTableItemsUpdated);
    };
  }, [isOpen, reservation?.id, loadBill, onSettledSuccess]);

  const handleCancelQueuedItem = async (item: IBillItem) => {
    setCancellingItemId(item.id);
    try {
      await kitchenService.updateOrderItemStatus(item.id, {
        status: 'CANCELLED',
        cancelledReason: 'Hủy món chưa làm trước khi quyết toán',
      });
      toast.success(`Đã hủy "${item.name}" khỏi hóa đơn và hàng đợi bếp.`);
      setConfirmUnserved(false);
      await loadBill();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể hủy món chưa làm.');
    } finally {
      setCancellingItemId(null);
    }
  };

  const handleCancelAllQueued = async () => {
    if (!bill) return;
    const queuedItems = bill.items.filter((item) => item.status === 'QUEUED');
    if (queuedItems.length === 0) return;

    setIsCancellingAllQueued(true);
    try {
      await Promise.all(
        queuedItems.map((item) =>
          kitchenService.updateOrderItemStatus(item.id, {
            status: 'CANCELLED',
            cancelledReason: 'Hủy món chưa làm trước khi quyết toán',
          }),
        ),
      );
      toast.success(`Đã hủy ${queuedItems.length} món chưa làm khỏi hóa đơn.`);
      setConfirmUnserved(false);
      await loadBill();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể hủy các món chưa làm.');
    } finally {
      setIsCancellingAllQueued(false);
    }
  };

  const handleSettle = async () => {
    if (!reservation?.id || !bill) return;
    const unserved = computeClientUnservedSummary(bill);
    if (unserved.totalUnserved > 0 && !confirmUnserved) {
      toast.error('Vui lòng hủy món chưa làm hoặc xác nhận các món chưa phục vụ trước khi quyết toán.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res: any = await reservationService.settleBill(reservation.id, {
        paymentMethod,
        note: cashNote.trim() || undefined,
        confirmUnservedItems: unserved.totalUnserved > 0 ? true : undefined,
      });

      const resData = res?.data?.data || res?.data || res;

      if (paymentMethod === 'MOMO' || paymentMethod === 'SEPAY') {
        if (resData?.payUrl) {
          setOnlinePayUrl(resData.payUrl);
          toast.success('Đã tạo liên kết thanh toán. Quét mã QR hoặc nhấn vào link.');
        } else {
          toast.error('Không nhận được liên kết thanh toán từ cổng.');
        }
      } else {
        toast.success(`Đã thu tiền mặt & Hoàn tất quyết toán bàn #${reservation.reservationCode}.`);
        await loadBill();
        if (onSettledSuccess) onSettledSuccess();
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Quyết toán hóa đơn thất bại.';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSelectMethod = (method: PaymentProvider) => {
    setPaymentMethod(method);
    setOnlinePayUrl(null);
  };

  if (!reservation) return null;

  const renderModalContent = () => {
    if (isLoading) {
      return (
        <div className="py-16 flex flex-col items-center justify-center gap-2 text-gray-500 dark:text-gray-400">
          <RefreshCw size={26} className="animate-spin text-primary" />
          <p className="text-sm">Đang tải bảng kê hóa đơn và tiền cọc...</p>
        </div>
      );
    }

    if (!bill) {
      return (
        <div className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
          Không tìm thấy thông tin hóa đơn.
        </div>
      );
    }

    const unservedSummary = computeClientUnservedSummary(bill);
    const hasUnservedItems = !bill.isSettled && unservedSummary.totalUnserved > 0;
    const settleDisabled =
      isSubmitting ||
      isCancellingAllQueued ||
      Boolean(cancellingItemId) ||
      (hasUnservedItems && !confirmUnserved);

    return (
      <div className="space-y-4 text-sm">
        <SettlementInvoiceSummary
          bill={bill}
          printAreaRef={printAreaRef}
          cancellingItemId={cancellingItemId}
          onCancelQueuedItem={handleCancelQueuedItem}
        />

        {hasUnservedItems && (
          <SettlementUnservedWarning
            summary={unservedSummary}
            isCancellingAll={isCancellingAllQueued}
            confirmUnserved={confirmUnserved}
            onCancelAllQueued={handleCancelAllQueued}
            onToggleConfirm={setConfirmUnserved}
          />
        )}

        <SettlementPaymentSection
          bill={bill}
          paymentMethod={paymentMethod}
          cashNote={cashNote}
          onlinePayUrl={onlinePayUrl}
          onSelectMethod={handleSelectMethod}
          onChangeCashNote={setCashNote}
          onPrint={handlePrint}
        />

        <div className="pt-3 border-t border-gray-200 dark:border-slate-700 flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-2 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Printer size={15} />
            <span>In phiếu tạm</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-gray-200 dark:border-slate-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              Đóng
            </button>

            {!bill.isSettled && (
              <button
                type="button"
                disabled={settleDisabled}
                onClick={handleSettle}
                className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl text-sm font-semibold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {renderSettleSubmitContent(isSubmitting, paymentMethod, bill.remainingAmount)}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Quyết toán hóa đơn #${reservation.reservationCode}`} maxWidth="max-w-2xl">
      {renderModalContent()}
    </Modal>
  );
};

export default ReservationSettlementModal;
