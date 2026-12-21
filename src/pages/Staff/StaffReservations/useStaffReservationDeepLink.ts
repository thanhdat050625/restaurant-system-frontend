import { useEffect, useRef, type MutableRefObject } from 'react';
import { type SetURLSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { extractEntityByKey } from '../../../features/notifications/notificationVisuals';
import { reservationService } from '../../../services/reservationService';
import { IReservation } from '../../../types/reservation.type';
import { getReservationTablesList } from '../../Reservation/reservationUtils';

interface UseStaffReservationDeepLinkParams {
  branchId?: string;
  loading: boolean;
  dateFilter: string;
  searchParams: URLSearchParams;
  setSearchParams: SetURLSearchParams;
  reservationsRef: MutableRefObject<IReservation[]>;
  extractReservationList: (rawData: unknown) => IReservation[];
  onDateChange: (date: string) => void;
  onResetFilters: () => void;
  onOpenDetail: (reservation: IReservation) => void;
  onOpenSettlement: (reservation: IReservation) => void;
}

const matchesSeatedTable = (reservation: IReservation, tableId: string): boolean =>
  reservation.status === 'SEATED' &&
  getReservationTablesList(reservation).some((table) => table.id === tableId);

export function useStaffReservationDeepLink({
  branchId,
  loading,
  dateFilter,
  searchParams,
  setSearchParams,
  reservationsRef,
  extractReservationList,
  onDateChange,
  onResetFilters,
  onOpenDetail,
  onOpenSettlement,
}: UseStaffReservationDeepLinkParams): void {
  const handledKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const codeParam = searchParams.get('code')?.trim();
    const shouldSettle = searchParams.get('settle') === '1';
    const settleTableParam = searchParams.get('settleTable')?.trim();

    if (!codeParam && !settleTableParam) {
      handledKeyRef.current = null;
      return;
    }
    if (branchId && loading) return;

    const clearParams = () => {
      const next = new URLSearchParams(searchParams);
      next.delete('code');
      next.delete('settle');
      next.delete('settleTable');
      setSearchParams(next, { replace: true });
    };

    const openTarget = (reservation: IReservation, settle: boolean) => {
      const resDate = String(reservation.reservationDate).slice(0, 10);
      if (resDate && resDate !== dateFilter) {
        onDateChange(resDate);
      }
      onResetFilters();
      if (settle) {
        onOpenSettlement(reservation);
      } else {
        onOpenDetail(reservation);
      }
    };

    if (codeParam) {
      const existing = reservationsRef.current.find(
        (reservation) => reservation.reservationCode === codeParam,
      );
      if (existing) {
        openTarget(existing, shouldSettle);
        clearParams();
        return;
      }

      if (handledKeyRef.current === codeParam) return;
      handledKeyRef.current = codeParam;

      reservationService
        .getReservationById(codeParam)
        .then((res) => {
          const found = extractEntityByKey<IReservation>(res, 'reservationCode');
          if (found) {
            openTarget(found, shouldSettle);
          } else {
            toast.error('Không tìm thấy đơn đặt bàn.');
          }
        })
        .catch(() => {
          toast.error('Không tìm thấy đơn đặt bàn.');
        })
        .finally(clearParams);
      return;
    }

    if (settleTableParam) {
      const localMatch = reservationsRef.current.find((reservation) =>
        matchesSeatedTable(reservation, settleTableParam),
      );
      if (localMatch) {
        openTarget(localMatch, true);
        clearParams();
        return;
      }

      const key = `table:${settleTableParam}`;
      if (handledKeyRef.current === key) return;
      handledKeyRef.current = key;

      reservationService
        .getReservations({ branchId, status: 'SEATED', limit: 100 })
        .then((res) => {
          const items = extractReservationList(res?.data);
          const found = items.find((reservation) =>
            matchesSeatedTable(reservation, settleTableParam),
          );
          if (found) {
            openTarget(found, true);
          } else {
            toast.error('Bàn này không gắn với đơn đặt bàn đang phục vụ để quyết toán.');
          }
        })
        .catch(() => {
          toast.error('Không tìm thấy đơn đặt bàn cần quyết toán cho bàn này.');
        })
        .finally(clearParams);
    }
  }, [
    searchParams,
    setSearchParams,
    branchId,
    loading,
    dateFilter,
    reservationsRef,
    extractReservationList,
    onDateChange,
    onResetFilters,
    onOpenDetail,
    onOpenSettlement,
  ]);
}
