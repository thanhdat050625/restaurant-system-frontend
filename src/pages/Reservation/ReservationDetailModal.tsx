import React from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Users,
  Phone,
  Mail,
  User,
  UtensilsCrossed,
  FileText,
  MapPin,
  CheckCircle2,
  Clock3,
  XCircle,
  AlertTriangle,
  Building2,
  QrCode,
  ExternalLink,
  CreditCard,
  Printer,
} from 'lucide-react';
import Modal from '../../components/ui/Modal';
import SafeImage from '../../components/common/SafeImage';
import { IReservation, ReservationStatus } from '../../types/reservation.type';
import { formatPrice } from '../../utils/helpers';
import { formatReservationTablesText, getReservationDisplayFoodInfo } from './reservationUtils';

export interface ReservationDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservation: IReservation | null;
  onAssignTable?: (reservation: IReservation) => void;
  onOrderFood?: (reservation: IReservation) => void;
  onOpenQR?: (reservation: IReservation) => void;
  onOpenTableQR?: (reservation: IReservation) => void;
}

const statusBadgeMap: Record<
  ReservationStatus,
  { label: string; bg: string; text: string; icon: React.ComponentType<any> }
> = {
  AWAITING_PAYMENT: {
    label: 'Chờ thanh toán',
    bg: 'bg-orange-100 dark:bg-orange-950/60',
    text: 'text-orange-800 dark:text-orange-300',
    icon: Clock3,
  },
  PENDING: {
    label: 'Chờ duyệt',
    bg: 'bg-amber-100 dark:bg-amber-950/60',
    text: 'text-amber-800 dark:text-amber-300',
    icon: Clock3,
  },
  CONFIRMED: {
    label: 'Đã nhận chỗ',
    bg: 'bg-blue-100 dark:bg-blue-950/60',
    text: 'text-blue-800 dark:text-blue-300',
    icon: CheckCircle2,
  },
  SEATED: {
    label: 'Đang dùng bữa',
    bg: 'bg-emerald-100 dark:bg-emerald-950/60',
    text: 'text-emerald-800 dark:text-emerald-300',
    icon: UtensilsCrossed,
  },
  COMPLETED: {
    label: 'Đã hoàn thành',
    bg: 'bg-gray-100 dark:bg-gray-800',
    text: 'text-gray-700 dark:text-gray-300',
    icon: CheckCircle2,
  },
  CANCELLED: {
    label: 'Đã hủy đơn',
    bg: 'bg-red-100 dark:bg-red-950/60',
    text: 'text-red-800 dark:text-red-300',
    icon: XCircle,
  },
  NO_SHOW: {
    label: 'Khách không đến',
    bg: 'bg-purple-100 dark:bg-purple-950/60',
    text: 'text-purple-800 dark:text-purple-300',
    icon: AlertTriangle,
  },
};

export const ReservationDetailModal: React.FC<ReservationDetailModalProps> = ({
  isOpen,
  onClose,
  reservation,
  onAssignTable,
  onOrderFood,
  onOpenQR,
  onOpenTableQR,
}) => {
  if (!reservation) return null;

  const statusInfo = statusBadgeMap[reservation.status] || {
    label: reservation.status,
    bg: 'bg-gray-100',
    text: 'text-gray-700',
    icon: Clock3,
  };
  const StatusIcon = statusInfo.icon;

  const orders = reservation.orders || [];
  const foodInfo = getReservationDisplayFoodInfo(reservation);
  const isSeatedWithTable =
    reservation.status === 'SEATED' && Boolean(reservation.table?.id);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Chi tiết đặt bàn #${reservation.reservationCode}`}>
      <div className="space-y-4 text-sm">
        {/* Status & Timing Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-gray-50 dark:bg-slate-800/80 rounded-xl border border-gray-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${statusInfo.bg} ${statusInfo.text}`}
            >
              <StatusIcon size={14} />
              {statusInfo.label}
            </span>
            <span className="text-xs text-gray-400 font-mono">#{reservation.reservationCode}</span>
          </div>

          <div className="flex items-center gap-3 text-xs font-semibold text-gray-700 dark:text-gray-300">
            <span className="flex items-center gap-1 text-primary">
              <Calendar size={14} />
              {reservation.reservationDate.split('T')[0]}
            </span>
            <span className="flex items-center gap-1 text-amber-600">
              <Clock size={14} />
              {reservation.reservationTime} ({reservation.slotDurationMinutes || 90}p)
            </span>
          </div>
        </div>

        {/* Branch Info */}
        {reservation.branch && (
          <div className="p-3.5 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 space-y-1.5 text-xs">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Chi nhánh phục vụ</h4>
            <div className="flex items-center gap-2 text-gray-800 dark:text-gray-100 font-bold">
              <Building2 size={15} className="text-primary shrink-0" />
              <span>{reservation.branch.name}</span>
            </div>
            {reservation.branch.streetAddress && (
              <p className="text-gray-600 dark:text-gray-400 pl-6">
                Địa chỉ: {reservation.branch.streetAddress}
              </p>
            )}
            {reservation.branch.phone && (
              <p className="text-gray-600 dark:text-gray-400 pl-6">
                Hotline:{' '}
                <a href={`tel:${reservation.branch.phone}`} className="text-primary hover:underline font-mono">
                  {reservation.branch.phone}
                </a>
              </p>
            )}
          </div>
        )}

        {/* Customer Information */}
        <div className="p-3.5 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Thông tin khách hàng</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-2 text-gray-800 dark:text-gray-200">
              <User size={15} className="text-gray-400 shrink-0" />
              <span className="font-semibold">{reservation.customerName}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-800 dark:text-gray-200">
              <Phone size={15} className="text-gray-400 shrink-0" />
              <a href={`tel:${reservation.customerPhone}`} className="text-primary hover:underline font-mono">
                {reservation.customerPhone}
              </a>
            </div>
            {reservation.customerEmail && (
              <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400 sm:col-span-2">
                <Mail size={15} className="text-gray-400 shrink-0" />
                <span>{reservation.customerEmail}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-gray-800 dark:text-gray-200">
              <Users size={15} className="text-gray-400 shrink-0" />
              <span>
                Số khách: <strong>{reservation.guestCount} người</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Table Assignment Info */}
        <div className="p-3.5 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Vị trí bàn phục vụ</h4>
            {reservation.status === 'CONFIRMED' && onAssignTable && (
              <button
                type="button"
                onClick={() => onAssignTable(reservation)}
                className="text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                {formatReservationTablesText(reservation) ? 'Đổi bàn khác' : 'Xếp bàn ngay'}
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
            <MapPin size={15} className="text-primary shrink-0" />
            {formatReservationTablesText(reservation) ? (
              <span>
                <strong className="text-primary font-bold">{formatReservationTablesText(reservation)}</strong>
                {reservation.tableType && !(reservation.reservationTables && reservation.reservationTables.length > 1) && (
                  <span className="text-gray-400 ml-1">
                    - {reservation.tableType.name} ({reservation.tableType.capacity} chỗ)
                  </span>
                )}
              </span>
            ) : (
              <span className="text-amber-600 dark:text-amber-400 font-medium">
                Chưa xếp bàn cụ thể{' '}
                {reservation.tableType ? `(Yêu cầu: ${reservation.tableType.name})` : ''}
              </span>
            )}
          </div>
        </div>

        {/* Special Notes */}
        {reservation.specialNotes && (
          <div className="p-3 bg-amber-50/60 dark:bg-amber-950/30 rounded-xl border border-amber-200/60 dark:border-amber-900/40 text-xs">
            <div className="flex items-start gap-2 text-amber-800 dark:text-amber-300">
              <FileText size={15} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Ghi chú từ khách:</p>
                <p className="mt-0.5 italic">"{reservation.specialNotes}"</p>
              </div>
            </div>
          </div>
        )}

        {/* Cancelled Reason */}
        {reservation.cancelledReason && (
          <div className="p-3 bg-red-50/60 dark:bg-red-950/30 rounded-xl border border-red-200/60 dark:border-red-900/40 text-xs">
            <div className="flex items-start gap-2 text-red-800 dark:text-red-300">
              <XCircle size={15} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Lý do hủy:</p>
                <p className="mt-0.5">{reservation.cancelledReason}</p>
              </div>
            </div>
          </div>
        )}

        {/* Pre-ordered / Live Table Food Items */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
              <UtensilsCrossed size={14} className="text-primary" />
              Món ăn tại bàn ({foodInfo.itemCount} phần)
              {foodInfo.invoice?.invoiceCode && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary normal-case">
                  {foodInfo.invoice.invoiceCode}
                </span>
              )}
            </h4>
            <div className="flex items-center gap-3">
              {['PENDING', 'CONFIRMED', 'SEATED'].includes(reservation.status) && onOrderFood && (
                <button
                  type="button"
                  onClick={() => onOrderFood(reservation)}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer flex items-center gap-1"
                >
                  {foodInfo.itemCount > 0 ? '+ Gọi thêm món' : '+ Gọi món ngay'}
                </button>
              )}
              {foodInfo.itemCount > 0 && (
                <span className="text-xs font-bold text-primary font-mono">
                  Tổng: {formatPrice(foodInfo.totalAmount)}
                </span>
              )}
            </div>
          </div>

          {foodInfo.itemCount === 0 ? (
            <p className="text-xs text-gray-400 italic py-2 text-center bg-gray-50 dark:bg-slate-800/40 rounded-xl">
              Chưa có món ăn nào được gọi cho bàn này.
            </p>
          ) : foodInfo.isDineInInvoice && foodInfo.invoice?.batches?.length ? (
            <div className="space-y-2.5 max-h-56 overflow-y-auto custom-scrollbar">
              {foodInfo.invoice.batches.map((batch) => (
                <div
                  key={batch.id}
                  className="p-2.5 bg-gray-50 dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700/60 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] font-bold text-primary">
                    <span>Đợt #{batch.batchNumber}</span>
                    {batch.note && (
                      <span className="text-gray-400 font-normal italic truncate max-w-[180px]">
                        {batch.note}
                      </span>
                    )}
                  </div>
                  {(batch.items || []).map((it) => {
                    const itemPrice = Number(it.unitPrice || 0);
                    const subtotal = Number(it.subtotal || itemPrice * it.quantity);
                    return (
                      <div key={it.id} className="flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-gray-800 dark:text-gray-100 truncate">
                            {it.menuItem?.name || 'Món ăn'}
                          </span>
                          <span className="text-gray-400 shrink-0">× {it.quantity}</span>
                        </div>
                        <span className="font-bold font-mono text-gray-800 dark:text-gray-200 shrink-0">
                          {formatPrice(subtotal)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
              {orders.map((o) => {
                const itemPrice = Number(o.unitPrice || 0);
                const subtotal = itemPrice * o.quantity;
                return (
                  <div
                    key={o.id}
                    className="flex items-center justify-between gap-3 p-2.5 bg-gray-50 dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700/60 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <SafeImage
                        src={o.menuItem?.imageUrl}
                        alt={o.menuItem?.name || 'Món ăn'}
                        fallbackType="dish"
                        className="w-10 h-10 rounded-lg object-cover border border-gray-200 dark:border-slate-700 shrink-0"
                        fallbackNode={
                          <div className="w-10 h-10 rounded-lg bg-gray-200 dark:bg-slate-700 flex items-center justify-center text-gray-400 shrink-0">
                            <UtensilsCrossed size={16} />
                          </div>
                        }
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-gray-800 dark:text-gray-100 truncate">
                          {o.menuItem?.name || 'Món ăn'}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          {formatPrice(itemPrice)} × {o.quantity}
                        </p>
                        {o.note && <p className="text-[10px] text-amber-600 italic truncate">"{o.note}"</p>}
                      </div>
                    </div>
                    <span className="font-bold font-mono text-gray-800 dark:text-gray-200 shrink-0">
                      {formatPrice(subtotal)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Payment & Deposit Transactions */}
        {reservation.payments && reservation.payments.length > 0 && (
          <div className="p-3.5 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
              <CreditCard size={14} className="text-primary" />
              Lịch sử giao dịch tiền cọc
            </h4>
            <div className="space-y-2">
              {reservation.payments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 dark:bg-slate-700/50 text-xs"
                >
                  <div>
                    <p className="font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                      <span>
                        {p.provider === 'CASH'
                          ? 'Tiền mặt'
                          : p.provider === 'MOMO'
                            ? 'Ví MoMo'
                            : p.provider === 'SEPAY'
                              ? 'Cổng SePay'
                              : p.provider}
                      </span>
                      <span className="text-[10px] text-primary font-bold">
                        {p.purpose === 'RESERVATION_DEPOSIT' ? '· Tiền cọc' : '· Quyết toán'}
                      </span>
                      <span className="font-mono text-gray-400 text-[11px]">#{p.transactionCode}</span>
                    </p>
                    <p className="text-[11px] text-gray-400">
                      {p.paidAt
                        ? `Thanh toán lúc ${new Date(p.paidAt).toLocaleTimeString('vi-VN')} ${new Date(p.paidAt).toLocaleDateString('vi-VN')}`
                        : 'Chờ giao dịch'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold font-mono text-primary">{formatPrice(Number(p.amount))}</p>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        p.status === 'SUCCESS'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : p.status === 'REFUNDED'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                      }`}
                    >
                      {p.status === 'SUCCESS'
                        ? 'Thành công'
                        : p.status === 'REFUNDED'
                          ? 'Đã hoàn tiền'
                          : 'Đang xử lý'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer actions */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {onOpenQR && ['PENDING', 'CONFIRMED'].includes(reservation.status) && (
              <button
                type="button"
                onClick={() => onOpenQR(reservation)}
                className="px-3.5 py-2 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <QrCode size={14} />
                <span>Mã QR Check-in</span>
              </button>
            )}
            {isSeatedWithTable && onOpenTableQR && (
              <button
                type="button"
                onClick={() => onOpenTableQR(reservation)}
                className="px-3.5 py-2 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <QrCode size={14} />
                <span>QR Gọi món bàn</span>
              </button>
            )}
            {isSeatedWithTable && reservation.table && (
              <Link
                to={`/table-order/${reservation.table.id}`}
                onClick={onClose}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
              >
                <ExternalLink size={14} />
                <span>Mở Menu Bàn</span>
              </Link>
            )}

            {reservation.status === 'COMPLETED' && (
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Printer size={14} />
                <span>In hóa đơn</span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </Modal>
  );
};
