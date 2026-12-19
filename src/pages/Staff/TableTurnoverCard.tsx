import React, { useState, useEffect } from 'react';
import { BrushCleaning, Users, UserCheck, CheckCircle, Clock, ShieldAlert, Lock, QrCode, Receipt } from 'lucide-react';
import { ITable } from '../../types/admin/table.type';
import ConfirmModal from '../../components/ui/ConfirmModal';
import {
  getEstimatedEndTime,
  getNonTodayReservationDateLabel,
} from '../Reservation/reservationUtils';

interface TableTurnoverCardProps {
  table: ITable;
  onUpdateStatus: (tableId: string, status: string) => void;
  onViewQr?: (table: ITable) => void;
  onViewInvoice?: (table: ITable) => void;
  isUpdating: boolean;
}

const statusMap: Record<string, { label: string; bg: string; text: string; border: string }> = {
  AVAILABLE: {
    label: 'Sẵn sàng',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    text: 'text-emerald-700 dark:text-emerald-400',
    border: 'border-emerald-200 dark:border-emerald-800/60',
  },
  OCCUPIED: {
    label: 'Đang có khách',
    bg: 'bg-blue-50 dark:bg-blue-950/40',
    text: 'text-blue-700 dark:text-blue-400',
    border: 'border-blue-200 dark:border-blue-800/60',
  },
  DIRTY: {
    label: 'Cần dọn dẹp',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    text: 'text-amber-800 dark:text-amber-400',
    border: 'border-amber-300 dark:border-amber-700',
  },
  MAINTENANCE: {
    label: 'Bảo trì / Tạm khóa',
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-600 dark:text-slate-400',
    border: 'border-slate-200 dark:border-slate-700',
  },
};

const getDirtyTimerContainerClass = (isUrgent: boolean, isWarning: boolean): string => {
  if (isUrgent) {
    return 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 border border-red-200';
  }
  if (isWarning) {
    return 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200';
  }
  return 'bg-slate-50 text-slate-700 dark:bg-slate-900 dark:text-slate-300 border border-slate-200';
};

interface TableDirtyTimerProps {
  isUrgent: boolean;
  isWarning: boolean;
  timerText: string;
}

const TableDirtyTimer: React.FC<TableDirtyTimerProps> = ({ isUrgent, isWarning, timerText }) => (
  <div
    className={`mt-2 px-2.5 py-1.5 rounded-xl text-sm font-semibold flex items-center justify-between ${getDirtyTimerContainerClass(isUrgent, isWarning)}`}
  >
    <div className="flex items-center gap-1.5">
      {isUrgent ? (
        <ShieldAlert size={15} className="text-red-600 animate-bounce" />
      ) : (
        <Clock size={15} className={isWarning ? 'text-amber-600' : 'text-slate-400'} />
      )}
      <span>Chờ dọn:</span>
    </div>
    <span className="font-mono font-bold text-base">{timerText}</span>
  </div>
);

interface TableStatusActionButtonProps {
  status: string;
  tableId: string;
  isUpdating: boolean;
  onUpdateStatus: (tableId: string, status: string) => void;
  onRequestLeave: () => void;
}

const TableStatusActionButton: React.FC<TableStatusActionButtonProps> = ({
  status,
  tableId,
  isUpdating,
  onUpdateStatus,
  onRequestLeave,
}) => {
  if (status === 'DIRTY') {
    return (
      <button
        type="button"
        disabled={isUpdating}
        onClick={() => onUpdateStatus(tableId, 'AVAILABLE')}
        className="w-full py-2 px-3 bg-amber-500 hover:bg-amber-600 active:scale-[0.98] text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
      >
        <BrushCleaning size={15} />
        <span>Đã dọn sạch</span>
      </button>
    );
  }

  if (status === 'OCCUPIED') {
    return (
      <button
        type="button"
        disabled={isUpdating}
        onClick={onRequestLeave}
        className="w-full py-2 px-3 bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:hover:bg-blue-900/60 dark:text-blue-300 text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
      >
        <UserCheck size={15} />
        <span>Khách rời bàn</span>
      </button>
    );
  }

  if (status === 'AVAILABLE') {
    return (
      <button
        type="button"
        disabled={isUpdating}
        onClick={() => onUpdateStatus(tableId, 'OCCUPIED')}
        className="w-full py-2 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-slate-200 text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
      >
        <CheckCircle size={15} className="text-emerald-500" />
        <span>Xếp khách vào</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={isUpdating}
      onClick={() => onUpdateStatus(tableId, 'AVAILABLE')}
      className="w-full py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl transition-colors cursor-pointer"
    >
      Mở lại bàn
    </button>
  );
};

export const TableTurnoverCard: React.FC<TableTurnoverCardProps> = ({
  table,
  onUpdateStatus,
  onViewQr,
  onViewInvoice,
  isUpdating,
}) => {
  const [showConfirmLeave, setShowConfirmLeave] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  // Timer đếm giây chạy liên tục khi bàn đang DIRTY
  useEffect(() => {
    if (table.status !== 'DIRTY' || !table.dirtySince) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [table.status, table.dirtySince]);

  const currentStatus = statusMap[table.status] || {
    label: table.status,
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
  };

  // Tính số phút chờ dọn
  const elapsedSeconds = table.dirtySince
    ? Math.max(0, Math.floor((now - table.dirtySince) / 1000))
    : 0;
  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  const elapsedRemainderSeconds = elapsedSeconds % 60;
  const timerText = `${String(elapsedMinutes).padStart(2, '0')}:${String(elapsedRemainderSeconds).padStart(2, '0')}`;

  const isUrgent = table.status === 'DIRTY' && elapsedMinutes >= 10;
  const isWarning = table.status === 'DIRTY' && elapsedMinutes >= 5 && elapsedMinutes < 10;

  const currentReservationEndTime = table.currentReservation
    ? getEstimatedEndTime(
        table.currentReservation.reservationTime,
        table.currentReservation.slotDurationMinutes,
        table.currentReservation.estimatedEndTime,
      )
    : null;
  const currentReservationDateBadge = table.currentReservation
    ? getNonTodayReservationDateLabel(table.currentReservation.reservationDate)
    : null;
  const nextReservationEndTime = table.nextReservation
    ? getEstimatedEndTime(
        table.nextReservation.reservationTime,
        table.nextReservation.slotDurationMinutes,
        table.nextReservation.estimatedEndTime,
      )
    : null;

  return (
    <>
      <div
        className={`p-4 rounded-2xl border-2 transition-all flex flex-col justify-between gap-3 bg-white dark:bg-slate-800 shadow-sm ${
          isUrgent
            ? 'border-red-400 dark:border-red-600 shadow-red-100 ring-2 ring-red-300 animate-pulse'
            : currentStatus.border
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-baseline gap-1.5">
              <span className="font-extrabold text-base sm:text-lg text-slate-800 dark:text-slate-100">
                {table.tableNumber}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Tầng {table.floor}</span>
            </div>

            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                isUrgent
                  ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                  : `${currentStatus.bg} ${currentStatus.text}`
              }`}
            >
              {isUrgent ? 'Cần dọn gấp!' : currentStatus.label}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
            <Users size={15} className="text-primary" />
            <span>
              {table.tableType?.name || 'Bàn'} ({table.tableType?.capacity || 4} chỗ)
            </span>
          </div>

          {/* Timer đếm thời gian chờ dọn nếu bàn đang bẩn */}
          {table.status === 'DIRTY' && (
            <TableDirtyTimer isUrgent={isUrgent} isWarning={isWarning} timerText={timerText} />
          )}

          {/* Cảnh báo bàn đang giữ chỗ online */}
          {table.lockStatus?.isLocked && (
            <div className="mt-2 px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold">
                <Lock size={13} className="text-amber-600 animate-pulse" />
                <span>Đã có khách giữ chỗ</span>
              </div>
              {table.lockStatus.expiresIn && (
                <span className="font-mono font-bold text-xs">
                  {Math.floor(table.lockStatus.expiresIn / 60)}p
                </span>
              )}
            </div>
          )}

          {/* Đơn đặt bàn đang phục vụ tại bàn */}
          {table.currentReservation && (
            <div className="mt-2 px-2.5 py-2 rounded-xl bg-blue-50/85 dark:bg-blue-950/35 border border-blue-200/80 dark:border-blue-800/60 text-xs text-blue-900 dark:text-blue-200 space-y-1">
              <div className="flex items-center justify-between gap-1.5 font-bold">
                <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-300">
                  <Clock size={13} className="shrink-0" />
                  <span>Đang phục vụ</span>
                  {currentReservationDateBadge && (
                    <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200 font-mono text-[10px]">
                      {currentReservationDateBadge}
                    </span>
                  )}
                </span>
                <span className="text-[11px] font-semibold text-blue-600/90 dark:text-blue-300/90 truncate">
                  {table.currentReservation.guestCount} khách
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-blue-700/80 dark:text-blue-300/80">Giờ đặt:</span>
                <span className="font-mono font-bold">{table.currentReservation.reservationTime}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-blue-700/80 dark:text-blue-300/80">Dự kiến kết thúc:</span>
                <span className="font-mono font-bold">{currentReservationEndTime}</span>
              </div>
            </div>
          )}

          {/* Lượt khách đặt tiếp theo trong ngày */}
          {table.nextReservation && (
            <div className="mt-2 px-2.5 py-2 rounded-xl bg-orange-50/85 dark:bg-orange-950/35 border border-orange-200/70 dark:border-orange-800/60 text-xs text-orange-900 dark:text-orange-200 space-y-1">
              <div className="flex items-center justify-between gap-1.5 font-bold">
                <span className="inline-flex items-center gap-1 text-orange-700 dark:text-orange-300">
                  <Clock size={13} className="shrink-0" />
                  <span>Lượt đặt tới</span>
                </span>
                <span className="text-[11px] font-semibold text-orange-700/90 dark:text-orange-300/90">
                  {table.nextReservation.guestCount} khách
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-orange-800/75 dark:text-orange-300/80">Giờ đặt:</span>
                <span className="font-mono font-bold">{table.nextReservation.reservationTime}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-orange-800/75 dark:text-orange-300/80">Dự kiến kết thúc:</span>
                <span className="font-mono font-bold">{nextReservationEndTime}</span>
              </div>
            </div>
          )}

          {table.note && (
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 italic line-clamp-1">
              "{table.note}"
            </p>
          )}
        </div>

        {/* Nút hành động dọn dẹp hoặc chuyển trạng thái */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 space-y-1.5">
          {(onViewQr || onViewInvoice) && table.status !== 'MAINTENANCE' && (
            <div className="grid grid-cols-2 gap-1.5">
              {onViewQr && (
                <button
                  type="button"
                  onClick={() => onViewQr(table)}
                  className="py-1.5 px-2 bg-orange-50 hover:bg-orange-100 text-primary dark:bg-orange-950/40 dark:hover:bg-orange-900/50 text-xs font-bold rounded-xl flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  title="Xem mã QR gọi món của bàn"
                >
                  <QrCode size={14} />
                  <span>QR Bàn</span>
                </button>
              )}
              {onViewInvoice && (
                <button
                  type="button"
                  onClick={() => onViewInvoice(table)}
                  className="py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 dark:text-emerald-300 text-xs font-bold rounded-xl flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  title="Xem hóa đơn bàn ăn & thanh toán"
                >
                  <Receipt size={14} />
                  <span>Hóa đơn</span>
                </button>
              )}
            </div>
          )}

          <TableStatusActionButton
            status={table.status}
            tableId={table.id}
            isUpdating={isUpdating}
            onUpdateStatus={onUpdateStatus}
            onRequestLeave={() => setShowConfirmLeave(true)}
          />
        </div>
      </div>

      <ConfirmModal
        isOpen={showConfirmLeave}
        title="Xác nhận khách rời bàn"
        message={`Chuyển bàn ${table.tableNumber} sang trạng thái "Cần dọn dẹp"? Hệ thống sẽ tự động kích hoạt đồng hồ đếm thời gian chờ dọn.`}
        confirmText="Xác nhận"
        cancelText="Đóng"
        type="warning"
        onConfirm={() => {
          onUpdateStatus(table.id, 'DIRTY');
          setShowConfirmLeave(false);
        }}
        onClose={() => setShowConfirmLeave(false)}
      />
    </>
  );
};
