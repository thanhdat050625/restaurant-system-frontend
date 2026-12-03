import { IReservation } from '../../types/reservation.type';
import { TableQRTarget } from '../../components/table/TableQRModal';
import { IInvoice } from '../../types/dine-in.type';

/** Class dùng chung cho các bước đặt bàn (theo design token của site, hỗ trợ Light/Dark) */
export const ui = {
  card: 'bg-white dark:bg-dark-surface rounded-2xl border border-light-border dark:border-dark-border shadow-card',
  label: 'block text-xs font-medium text-text-secondary dark:text-text-light mb-1.5',
  input:
    'w-full px-4 py-3 rounded-xl border border-light-border dark:border-dark-border bg-light dark:bg-dark text-sm text-text-primary dark:text-white placeholder:text-text-light focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors',
  muted: 'text-text-secondary dark:text-text-light',
  heading: 'text-text-primary dark:text-white',
};

/** 'YYYY-MM-DD' -> 'Thứ Sáu, 30/10/2026' */
export const formatReservationDate = (date: string) => {
  if (!date) return '';
  const label = new Date(`${date}T00:00:00`).toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
};

/** Danh sách bàn đã gán cho đơn đặt bàn (hỗ trợ cả đơn nhiều bàn lẫn đơn cũ 1 bàn) */
export const getReservationTablesList = (
  reservation?: IReservation | null,
): Array<{ id: string; tableNumber: string; floor: number }> => {
  if (!reservation) return [];
  const fromPivot = (reservation.reservationTables || [])
    .map((rt) => rt.table)
    .filter(Boolean);
  if (fromPivot.length > 0) return fromPivot;
  return reservation.table ? [reservation.table] : [];
};

export const formatReservationTablesText = (
  reservation?: IReservation | null,
): string | null => {
  const list = getReservationTablesList(reservation);
  if (list.length === 0) return null;
  if (list.length === 1) {
    return `Bàn ${list[0].tableNumber} · Tầng ${list[0].floor}`;
  }
  return `Bàn ${list.map((t) => `${t.tableNumber} (T${t.floor})`).join(', ')}`;
};

/** Tạo object thông tin bàn dùng cho TableQRModal từ một đơn đặt bàn đã gán bàn */
export const buildTableQrTarget = (
  reservation?: IReservation | null,
): TableQRTarget | null => {
  if (!reservation?.table?.id) return null;
  return {
    id: reservation.table.id,
    tableNumber: reservation.table.tableNumber,
    floor: reservation.table.floor,
    branch: reservation.branch ? { id: reservation.branch.id, name: reservation.branch.name } : null,
    tableType: reservation.tableType
      ? {
          id: reservation.tableType.id,
          name: reservation.tableType.name,
          capacity: reservation.tableType.capacity,
        }
      : null,
  };
};

export interface ReservationDisplayFoodInfo {
  isDineInInvoice: boolean;
  invoice: IInvoice | null;
  itemCount: number;
  totalAmount: number;
  summaryText: string;
}

/** Tổng hợp danh sách món hiển thị trên thẻ đặt bàn (ưu tiên Hóa đơn bàn đang mở khi đã vào bàn) */
export const getReservationDisplayFoodInfo = (
  reservation: IReservation,
): ReservationDisplayFoodInfo => {
  const activeInvoice = reservation.invoices?.[0] ?? null;

  if (activeInvoice && (activeInvoice.batches?.length || reservation.status === 'SEATED')) {
    const activeItems = (activeInvoice.batches || []).flatMap((batch) =>
      (batch.items || []).filter((item) => item.status !== 'CANCELLED'),
    );
    const itemCount = activeItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = Number(activeInvoice.finalAmount || 0);
    const summaryText = activeItems
      .map((item) => `${item.menuItem?.name || 'Món'} x${item.quantity}`)
      .join(', ');

    return {
      isDineInInvoice: true,
      invoice: activeInvoice,
      itemCount,
      totalAmount,
      summaryText,
    };
  }

  const orders = reservation.orders || [];
  const itemCount = orders.reduce((sum, o) => sum + o.quantity, 0);
  const totalAmount = orders.reduce((sum, o) => sum + Number(o.unitPrice || 0) * o.quantity, 0);
  const summaryText = orders
    .map((o) => `${o.menuItem?.name || 'Món'} x${o.quantity}`)
    .join(', ');

  return {
    isDineInInvoice: false,
    invoice: activeInvoice,
    itemCount,
    totalAmount,
    summaryText,
  };
};
