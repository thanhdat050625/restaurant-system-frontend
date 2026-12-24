import { IInvoice, KitchenItemStatus } from './dine-in.type';
import { PaymentProvider, IPaymentTransaction } from './payment.type';

export type ReservationStatus =
  | 'AWAITING_PAYMENT'
  | 'PENDING'
  | 'CONFIRMED'
  | 'SEATED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export interface IPreOrderItem {
  menuItemId: string;
  quantity: number;
  note?: string;
  menuItem?: {
    id: string;
    name: string;
    price: number;
    imageUrl?: string;
  };
}

export interface ICreateReservationDto {
  branchId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  guestCount: number;
  reservationDate: string; // YYYY-MM-DD
  reservationTime: string; // HH:mm
  durationMinutes?: number;
  tableTypeId?: string;
  tableId?: string;
  tableIds?: string[];
  specialNotes?: string;
  paymentProvider?: PaymentProvider;
  preOrders?: IPreOrderItem[];
}

export interface IQueryAvailableSlotsParams {
  branchId: string;
  date: string;
  guestCount?: number;
  durationMinutes?: number;
}

export interface IAvailableSlot {
  time: string;
  isAvailable: boolean;
  remainingTables: number;
}

export interface IAvailableSlotsResponse {
  branchId: string;
  branchName: string;
  date: string;
  slotDurationMinutes: number;
  durationMinutes?: number;
  openTime?: string;
  closeTime?: string;
  slots: IAvailableSlot[];
  /** Lý do không có khung giờ (đóng cửa, không có bàn đủ chỗ, hết giờ trong ngày...) */
  message?: string;
}

export interface IReservation {
  id: string;
  reservationCode: string;
  branchId: string;
  userId?: string | null;
  tableTypeId?: string | null;
  tableId?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  guestCount: number;
  reservationDate: string;
  reservationTime: string;
  slotDurationMinutes: number;
  specialNotes?: string | null;
  status: ReservationStatus;
  cancelledReason?: string | null;
  createdAt: string;
  updatedAt: string;
  branch?: {
    id: string;
    name: string;
    phone: string;
    streetAddress?: string;
  };
  tableType?: {
    id: string;
    name: string;
    capacity: number;
  };
  table?: {
    id: string;
    tableNumber: string;
    floor: number;
  } | null;
  reservationTables?: {
    id: string;
    tableId: string;
    table: {
      id: string;
      tableNumber: string;
      floor: number;
      tableType?: {
        id: string;
        name: string;
        capacity: number;
      };
    };
  }[];
  orders?: {
    id: string;
    menuItemId: string;
    quantity: number;
    unitPrice: number;
    note?: string;
    menuItem?: {
      id: string;
      name: string;
      imageUrl?: string;
    };
  }[];
  invoices?: IInvoice[];
  payments?: IPaymentTransaction[];
  payUrl?: string;
  payment?: IPaymentTransaction;
  qrCheckInPayload?: string | null;
  qrImageUrl?: string | null;
  canCancel?: boolean;
}

export interface IBillItem {
  id: string;
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  note?: string | null;
  imageUrl?: string | null;
  batchNumber?: number;
  status?: KitchenItemStatus;
}

export interface IBillUnservedSummary {
  queuedCount: number;
  preparingCount: number;
  readyCount: number;
  totalUnserved: number;
}

export interface IReservationBill {
  reservationId: string;
  reservationCode: string;
  status: ReservationStatus;
  reservationDate: string;
  reservationTime: string;
  slotDurationMinutes: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  branch?: {
    id: string;
    name: string;
    phone?: string;
    streetAddress?: string;
    address?: string;
  };
  table?: {
    id: string;
    tableNumber: string;
    floor?: number;
  } | null;
  items: IBillItem[];
  unservedSummary?: IBillUnservedSummary;
  totalFoodAmount: number;
  depositAmount: number;
  settlementAmount: number;
  remainingAmount: number;
  isSettled: boolean;
  payments: IPaymentTransaction[];
}
