import { ITableType } from './table-type.type';
import { IBranch } from './branch.type';

export interface ITableLockStatus {
  isLocked: boolean;
  lockedByMe: boolean;
  expiresIn: number | null;
}

export interface ITableReservationSlot {
  id?: string;
  reservationCode?: string;
  reservationDate?: string;
  reservationTime: string;
  estimatedEndTime?: string;
  slotDurationMinutes?: number;
  customerName: string;
  guestCount: number;
  status?: string;
}

export type ITableNextReservation = ITableReservationSlot;

export interface ITable {
  id: string;
  tableNumber: string;
  floor: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'DIRTY';
  note?: string;
  branchId: string;
  tableTypeId: string;
  branch?: IBranch;
  tableType?: ITableType;
  lockStatus?: ITableLockStatus;
  /** Bàn đã có đơn đặt trong khung giờ đang xem (chỉ có ở API tìm bàn theo khung giờ) */
  isReserved?: boolean;
  /** Bàn hiện đang có khách ngồi trực tiếp/QR trong khung giờ sát hiện tại */
  isOccupiedNow?: boolean;
  /** Thời điểm chuyển sang trạng thái DIRTY (timestamp tính bằng mili-giây) */
  dirtySince?: number | null;
  /** Đơn đặt bàn hiện đang dùng bữa tại bàn (trạng thái SEATED) */
  currentReservation?: ITableReservationSlot | null;
  /** Lượt đặt bàn sắp tới trong ngày (nếu có) */
  nextReservation?: ITableReservationSlot | null;
}

export interface QueryRestaurantTableParams {
  page?: number;
  limit?: number;
  search?: string;
  branchId?: string;
  tableTypeId?: string;
  status?: string;
  floor?: number;
}

export interface SearchAvailableTablesParams {
  branchId: string;
  partySize: number;
  floor?: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  durationMinutes?: number;
  includeLocked?: boolean;
}
