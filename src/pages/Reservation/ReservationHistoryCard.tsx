import React from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Users,
  Building2,
  QrCode,
  XCircle,
  UtensilsCrossed,
  Eye,
  MapPin,
  ExternalLink,
  CreditCard,
  Star,
  MessageSquareReply,
} from 'lucide-react';
import { IReservation, ReservationStatus } from '../../types/reservation.type';
import { formatPrice } from '../../utils/helpers';
import { formatReservationTablesText, getReservationDisplayFoodInfo } from './reservationUtils';

interface ReservationHistoryCardProps {
  reservation: IReservation;
  onOpenQR: (res: IReservation) => void;
  onOpenTableQR?: (res: IReservation) => void;
  onOpenCancel: (res: IReservation) => void;
  onOpenOrderFood?: (res: IReservation) => void;
  onOpenDetail?: (res: IReservation) => void;
  onOpenReview?: (res: IReservation) => void;
  onOpenReviewDetail?: (res: IReservation) => void;
  hasAdminReply?: boolean;
  reviewedRating?: number;
}

const statusConfig: Record<ReservationStatus, { label: string; bg: string; text: string }> = {
  AWAITING_PAYMENT: {
    label: 'Chờ thanh toán',
    bg: 'bg-orange-100 dark:bg-orange-950/60',
    text: 'text-orange-800 dark:text-orange-300',
  },
  PENDING: { label: 'Chờ xác nhận', bg: 'bg-amber-100 dark:bg-amber-950/50', text: 'text-amber-800 dark:text-amber-300' },
  CONFIRMED: { label: 'Đã xác nhận', bg: 'bg-emerald-100 dark:bg-emerald-950/50', text: 'text-emerald-800 dark:text-emerald-300' },
  SEATED: { label: 'Đã nhận bàn', bg: 'bg-blue-100 dark:bg-blue-950/50', text: 'text-blue-800 dark:text-blue-300' },
  COMPLETED: { label: 'Hoàn tất', bg: 'bg-slate-100 dark:bg-slate-700', text: 'text-slate-700 dark:text-slate-300' },
  CANCELLED: { label: 'Đã hủy', bg: 'bg-rose-100 dark:bg-rose-950/50', text: 'text-rose-800 dark:text-rose-300' },
  NO_SHOW: { label: 'Không đến', bg: 'bg-slate-200 dark:bg-slate-800', text: 'text-slate-500' },
};

const getShortProviderLabel = (provider: string): string => {
  switch (provider) {
    case 'MOMO':
      return 'MoMo';
    case 'SEPAY':
      return 'SePay';
    case 'CASH':
      return 'Tiền mặt';
    default:
      return provider;
  }
};

const getPaymentAmountClass = (status: string): string => {
  if (status === 'SUCCESS') {
    return 'text-emerald-600 dark:text-emerald-400';
  }
  if (status === 'REFUNDED') {
    return 'text-rose-600 dark:text-rose-400';
  }
  return 'text-amber-600 dark:text-amber-400';
};

export const ReservationHistoryCard: React.FC<ReservationHistoryCardProps> = ({
  reservation,
  onOpenQR,
  onOpenTableQR,
  onOpenCancel,
  onOpenOrderFood,
  onOpenDetail,
  onOpenReview,
  onOpenReviewDetail,
  hasAdminReply,
  reviewedRating,
}) => {
  const status = statusConfig[reservation.status] || {
    label: reservation.status,
    bg: 'bg-slate-100',
    text: 'text-slate-700',
  };

  const dateFormatted = new Date(reservation.reservationDate).toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const foodInfo = getReservationDisplayFoodInfo(reservation);
  const tablesLabel = formatReservationTablesText(reservation);
  const canShowCheckInQR =
    reservation.status === 'PENDING' || reservation.status === 'CONFIRMED';
  const isSeatedWithTable =
    reservation.status === 'SEATED' && Boolean(reservation.table?.id);

  const canCancel = (reservation as any).canCancel ?? (reservation.status === 'PENDING' || reservation.status === 'CONFIRMED');

  const renderTableLocation = () => {
    if (tablesLabel) {
      return <strong className="text-primary font-bold">{tablesLabel}</strong>;
    }
    if (reservation.tableType) {
      return <>{reservation.tableType.name}</>;
    }
    return <span className="text-slate-400">Chưa xếp số bàn</span>;
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-700/80 shadow-sm space-y-4">
      {/* Top row: Code and Status */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-700/60">
        <div>
          <span className="text-[11px] text-slate-400 font-medium block">Mã đặt bàn</span>
          <button
            type="button"
            onClick={() => onOpenDetail && onOpenDetail(reservation)}
            className="font-mono font-bold text-sm text-primary hover:underline cursor-pointer"
          >
            #{reservation.reservationCode}
          </button>
        </div>
        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${status.bg} ${status.text}`}>
          {status.label}
        </span>
      </div>

      {/* Info details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-2">
          <Building2 size={15} className="text-primary shrink-0" />
          <span className="font-semibold text-slate-800 dark:text-slate-100 line-clamp-1">
            {reservation.branch?.name}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Calendar size={15} className="text-primary shrink-0" />
          <span>{dateFormatted} lúc <strong>{reservation.reservationTime}</strong></span>
        </div>

        <div className="flex items-center gap-2">
          <Users size={15} className="text-primary shrink-0" />
          <span>{reservation.guestCount} khách ({reservation.slotDurationMinutes || 90} phút)</span>
        </div>

        <div className="flex items-center gap-2">
          <MapPin size={15} className="text-primary shrink-0" />
          <span className="line-clamp-1">{renderTableLocation()}</span>
        </div>
      </div>

      {/* Pre-ordered / Live Table Food Summary */}
      {foodInfo.itemCount > 0 && (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-100 dark:border-slate-700 space-y-1.5 text-xs">
          <div className="flex items-center justify-between font-semibold text-slate-800 dark:text-slate-200">
            <span className="flex items-center gap-1.5 text-primary">
              <UtensilsCrossed size={14} />
              {foodInfo.isDineInInvoice ? 'Món đang dùng tại bàn' : 'Món gọi trước'} ({foodInfo.itemCount} phần)
              {foodInfo.invoice?.invoiceCode && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                  {foodInfo.invoice.invoiceCode}
                </span>
              )}
            </span>
            <span>{formatPrice(foodInfo.totalAmount)}</span>
          </div>
          {foodInfo.summaryText && (
            <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
              {foodInfo.summaryText}
            </div>
          )}
        </div>
      )}

      {/* Seated Table Ordering Prompt */}
      {isSeatedWithTable && reservation.table && (
        <div className="p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-emerald-800 dark:text-emerald-300">
            <p className="font-bold">
              {tablesLabel || `Bàn ${reservation.table.tableNumber}`} đã sẵn sàng gọi món!
            </p>
            <p className="text-[11px] opacity-90">
              Mở thực đơn bàn hoặc lấy mã QR cho bạn bè cùng bàn quét gọi món xuống Bếp.
            </p>
          </div>
          <Link
            to={`/table-order/${reservation.table.id}`}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <ExternalLink size={13} />
            <span>Mở Menu Bàn</span>
          </Link>
        </div>
      )}

      {/* Payment Summary Badges */}
      {reservation.payments && reservation.payments.length > 0 && (
        <div className="space-y-1.5">
          {reservation.payments.slice(0, 2).map((p) => {
            const purposeLabel =
              p.purpose === 'RESERVATION_SETTLEMENT' ? 'Quyết toán' : 'Tiền cọc';
            const providerLabel = getShortProviderLabel(p.provider);

            return (
              <div
                key={p.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-primary/5 dark:bg-primary/10 border border-primary/20 text-xs"
              >
                <div className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                  <CreditCard size={14} className="text-primary" />
                  <span>
                    {purposeLabel} ({providerLabel}):
                  </span>
                </div>
                <span className={`font-bold font-mono ${getPaymentAmountClass(p.status)}`}>
                  {formatPrice(Number(p.amount))}
                  {p.status === 'REFUNDED' && ' (Đã hoàn)'}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Cancelled reason */}
      {reservation.cancelledReason && (
        <div className="text-xs text-rose-500 bg-rose-50 dark:bg-rose-950/30 p-2.5 rounded-xl">
          Lý do hủy: {reservation.cancelledReason}
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-700/60">
        <div>
          {onOpenDetail && (
            <button
              type="button"
              onClick={() => onOpenDetail(reservation)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Eye size={14} />
              <span>Xem chi tiết</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSeatedWithTable && onOpenTableQR && (
            <button
              type="button"
              onClick={() => onOpenTableQR(reservation)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-primary hover:bg-primary-dark transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <QrCode size={14} />
              <span>QR Gọi món bàn</span>
            </button>
          )}

          {reservation.status === 'SEATED' && onOpenOrderFood && (
            <button
              type="button"
              onClick={() => onOpenOrderFood(reservation)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-amber-500 hover:bg-amber-600 transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <UtensilsCrossed size={14} />
              <span>Gọi thêm món</span>
            </button>
          )}

          {canCancel && (
            <button
              type="button"
              onClick={() => onOpenCancel(reservation)}
              className="px-3 py-1.5 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <XCircle size={14} />
              <span>Hủy đặt bàn</span>
            </button>
          )}

          {canShowCheckInQR && (
            <button
              type="button"
              onClick={() => onOpenQR(reservation)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-primary hover:bg-primary-dark transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <QrCode size={14} />
              <span>Mã QR Check-in</span>
            </button>
          )}

          {reservation.status === 'COMPLETED' && (
            reviewedRating ? (
              <button
                type="button"
                onClick={() => onOpenReviewDetail?.(reservation)}
                disabled={!onOpenReviewDetail}
                title="Xem đánh giá của bạn và phản hồi từ nhà hàng"
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-default"
              >
                <Star size={13} className="fill-amber-400 text-amber-400" />
                <span>Xem đánh giá ({reviewedRating.toFixed(1)} ★)</span>
                {hasAdminReply && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/15 text-primary">
                    <MessageSquareReply size={10} />
                    Đã phản hồi
                  </span>
                )}
              </button>
            ) : (
              onOpenReview && (
                <button
                  type="button"
                  onClick={() => onOpenReview(reservation)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-amber-500 hover:bg-amber-600 transition-colors inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Star size={14} />
                  <span>Đánh giá trải nghiệm</span>
                </button>
              )
            )
          )}
        </div>
      </div>
    </div>
  );
};
