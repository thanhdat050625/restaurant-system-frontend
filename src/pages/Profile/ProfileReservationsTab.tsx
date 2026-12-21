import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, PlusCircle, UtensilsCrossed } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { reservationService } from '../../services/reservationService';
import { reviewService } from '../../services/reviewService';
import { socketService } from '../../services/socketService';
import { useAuth } from '../../features/auth/AuthContext';
import { extractEntityByKey } from '../../features/notifications/notificationVisuals';
import { IReservation } from '../../types/reservation.type';
import { ReservationHistoryCard } from '../Reservation/ReservationHistoryCard';
import { ReservationQRModal } from '../Reservation/ReservationQRModal';
import { ReservationDetailModal } from '../Reservation/ReservationDetailModal';
import { OrderFoodModal } from '../Reservation/OrderFoodModal';
import TableQRModal, { TableQRTarget } from '../../components/table/TableQRModal';
import { buildTableQrTarget } from '../Reservation/reservationUtils';
import ConfirmModal from '../../components/ui/ConfirmModal';
import { ReviewModal, ReviewTarget } from '../../components/reviews/ReviewModal';
import {
  ReviewDetailModal,
  ViewingReviewTarget,
} from '../../components/reviews/ReviewDetailModal';
import { IReview } from '../../types/review.type';

export const ProfileReservationsTab: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [timeline, setTimeline] = useState<'UPCOMING' | 'PAST'>('UPCOMING');
  const [reservations, setReservations] = useState<IReservation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedDetailReservation, setSelectedDetailReservation] = useState<IReservation | null>(null);
  const [selectedQRReservation, setSelectedQRReservation] = useState<IReservation | null>(null);
  const [selectedTableQR, setSelectedTableQR] = useState<TableQRTarget | null>(null);
  const [orderingFoodReservation, setOrderingFoodReservation] = useState<IReservation | null>(null);
  const [cancellingReservation, setCancellingReservation] = useState<IReservation | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [reviewedReservations, setReviewedReservations] = useState<Record<string, number>>({});
  const [reviewsByReservation, setReviewsByReservation] = useState<Record<string, IReview>>({});
  const [reviewTarget, setReviewTarget] = useState<ReviewTarget | null>(null);
  const [viewingReview, setViewingReview] = useState<ViewingReviewTarget | null>(null);

  const fetchReviewedMap = useCallback(async () => {
    try {
      const data = await reviewService.getMyReviews({ page: 1, limit: 100 });
      setReviewedReservations(data?.reviewedReservations || {});
      const map: Record<string, IReview> = {};
      for (const item of data?.items || []) {
        if (item.reservationId) {
          map[item.reservationId] = item;
        }
      }
      setReviewsByReservation(map);
    } catch {
      setReviewedReservations({});
      setReviewsByReservation({});
    }
  }, []);

  useEffect(() => {
    fetchReviewedMap();
  }, [fetchReviewedMap]);

  const handledCodeRef = useRef<string | null>(null);
  const reservationsRef = useRef<IReservation[]>([]);
  useEffect(() => {
    reservationsRef.current = reservations;
  }, [reservations]);

  const fetchReservations = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await reservationService.getMyReservations({ timeline });
      const data = (res as any)?.data?.data || (res as any)?.data;
      const items = Array.isArray(data) ? data : data?.items || [];
      setReservations(items);
    } catch {
      setReservations([]);
    } finally {
      setIsLoading(false);
    }
  }, [timeline]);

  useEffect(() => {
    fetchReservations();
  }, [fetchReservations]);

  // Mở chi tiết đơn đặt bàn khi khách bấm từ thông báo chuông / popup (?tab=reservations&code=RES-...)
  useEffect(() => {
    const codeParam = searchParams.get('code')?.trim();
    if (!codeParam) {
      handledCodeRef.current = null;
      return;
    }
    if (isLoading) return;

    const clearCodeParam = () => {
      const next = new URLSearchParams(searchParams);
      next.delete('code');
      setSearchParams(next, { replace: true });
    };

    const matched = reservationsRef.current.find(
      (r) => r.reservationCode === codeParam,
    );
    if (matched) {
      setSelectedDetailReservation(matched);
      clearCodeParam();
      return;
    }

    if (handledCodeRef.current === codeParam) return;
    handledCodeRef.current = codeParam;

    reservationService
      .getReservationById(codeParam)
      .then((res) => {
        const found = extractEntityByKey<IReservation>(res, 'reservationCode');
        if (found) {
          const isPastStatus =
            found.status === 'COMPLETED' ||
            found.status === 'CANCELLED' ||
            found.status === 'NO_SHOW';
          setTimeline(isPastStatus ? 'PAST' : 'UPCOMING');
          setSelectedDetailReservation(found);
        } else {
          toast.error('Không tìm thấy đơn đặt bàn tương ứng.');
        }
      })
      .catch(() => {
        toast.error('Không tìm thấy đơn đặt bàn tương ứng.');
      })
      .finally(() => {
        clearCodeParam();
      });
  }, [searchParams, setSearchParams, isLoading]);

  // Lắng nghe cập nhật trạng thái đặt bàn & món ăn tại bàn theo thời gian thực qua user:${user.id}
  useEffect(() => {
    if (!user?.id) return;

    socketService.connect(user.id);

    const handleCreated = () => {
      fetchReservations();
    };

    const handleUpdated = (updated?: Partial<IReservation>) => {
      if (updated?.status === 'SEATED' && updated?.table?.tableNumber) {
        toast.success(
          `Nhân viên đã mở bàn ${updated.table.tableNumber}! Mã QR gọi món tại bàn đã sẵn sàng.`,
        );
      }
      fetchReservations();
    };

    const handleBillOrBatchChanged = () => {
      fetchReservations();
    };

    socketService.on('reservation:created', handleCreated);
    socketService.on('reservation:updated', handleUpdated);
    socketService.on('reservation:statusChanged', handleUpdated);
    socketService.on('payment:updated', handleBillOrBatchChanged);
    socketService.on('table:batch_created', handleBillOrBatchChanged);
    socketService.on('table:bill_updated', handleBillOrBatchChanged);
    socketService.on('table:invoice_closed', handleBillOrBatchChanged);

    return () => {
      socketService.off('reservation:created', handleCreated);
      socketService.off('reservation:updated', handleUpdated);
      socketService.off('reservation:statusChanged', handleUpdated);
      socketService.off('payment:updated', handleBillOrBatchChanged);
      socketService.off('table:batch_created', handleBillOrBatchChanged);
      socketService.off('table:bill_updated', handleBillOrBatchChanged);
      socketService.off('table:invoice_closed', handleBillOrBatchChanged);
    };
  }, [user?.id, fetchReservations]);

  const seatedTableIdsKey = Array.from(
    new Set(
      reservations
        .filter((r) => r.status === 'SEATED')
        .map((r) => r.table?.id)
        .filter((id): id is string => Boolean(id)),
    ),
  )
    .sort((a, b) => a.localeCompare(b))
    .join(',');

  // Tham gia room table:${tableId} cho các đơn đang ngồi tại bàn để nhận cập nhật gọi món / hóa đơn realtime
  useEffect(() => {
    if (!user?.id || !seatedTableIdsKey) return;

    const tableIds = seatedTableIdsKey.split(',').filter(Boolean);
    tableIds.forEach((tableId) => {
      socketService.joinTable(tableId);
    });

    return () => {
      tableIds.forEach((tableId) => {
        socketService.leaveTable(tableId);
      });
    };
  }, [user?.id, seatedTableIdsKey]);

  const handleConfirmCancel = async () => {
    if (!cancellingReservation) return;
    setIsCancelling(true);
    try {
      await reservationService.cancelReservation(
        cancellingReservation.id,
        'Khách hàng tự hủy trên website.',
      );
      toast.success('Hủy đặt bàn thành công.');
      setCancellingReservation(null);
      fetchReservations();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Không thể hủy đặt bàn. Vui lòng thử lại.';
      toast.error(msg);
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <motion.div key="reservations" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-text-primary dark:text-white">Lịch sử đặt bàn</h2>
          <p className="text-xs text-text-secondary dark:text-text-light mt-0.5">Theo dõi các lượt đặt bàn và món ăn đã gọi trước</p>
        </div>
        <Link
          to="/reservation"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-sm"
        >
          <PlusCircle size={16} />
          Đặt bàn mới
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex rounded-xl bg-light-card dark:bg-dark-card p-1 max-w-xs mb-6 border border-light-border dark:border-dark-border">
        <button
          type="button"
          onClick={() => setTimeline('UPCOMING')}
          className={`flex-1 py-1.5 text-xs sm:text-sm font-bold rounded-lg transition-all ${
            timeline === 'UPCOMING'
              ? 'bg-primary text-white shadow-sm'
              : 'text-text-secondary dark:text-text-light hover:text-text-primary dark:hover:text-white'
          }`}
        >
          Sắp tới
        </button>
        <button
          type="button"
          onClick={() => setTimeline('PAST')}
          className={`flex-1 py-1.5 text-xs sm:text-sm font-bold rounded-lg transition-all ${
            timeline === 'PAST'
              ? 'bg-primary text-white shadow-sm'
              : 'text-text-secondary dark:text-text-light hover:text-text-primary dark:hover:text-white'
          }`}
        >
          Đã qua
        </button>
      </div>

      {/* Content */}
      {(() => {
        if (isLoading) {
          return (
            <div className="py-12 flex flex-col items-center justify-center text-text-light">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-xs">Đang tải lịch sử đặt bàn...</p>
            </div>
          );
        }
        if (reservations.length === 0) {
          return (
            <div className="py-12 px-4 text-center rounded-2xl border border-dashed border-light-border dark:border-dark-border bg-light-card/50 dark:bg-dark-card/50">
              <Calendar size={40} className="text-text-light mx-auto mb-3" />
              <p className="font-semibold text-text-primary dark:text-white text-sm mb-1">
                {timeline === 'UPCOMING' ? 'Không có lượt đặt bàn sắp tới' : 'Không có lịch sử đặt bàn'}
              </p>
              <p className="text-xs text-text-light max-w-sm mx-auto mb-4">
                {timeline === 'UPCOMING'
                  ? 'Bạn chưa có bàn nào đã đặt trước. Hãy đặt bàn ngay để nhà hàng chuẩn bị phục vụ chu đáo nhất!'
                  : 'Các lượt đặt bàn đã hoàn tất hoặc đã hủy sẽ hiển thị tại đây.'}
              </p>
              {timeline === 'UPCOMING' && (
                <Link
                  to="/reservation"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-dark text-white text-xs sm:text-sm font-semibold rounded-xl transition-all"
                >
                  <UtensilsCrossed size={16} /> Đặt bàn ngay
                </Link>
              )}
            </div>
          );
        }
        return (
          <div className="space-y-4">
            {reservations.map((res) => (
              <ReservationHistoryCard
                key={res.id}
                reservation={res}
                onOpenDetail={setSelectedDetailReservation}
                onOpenQR={setSelectedQRReservation}
                onOpenTableQR={(r) => setSelectedTableQR(buildTableQrTarget(r))}
                onOpenCancel={setCancellingReservation}
                onOpenOrderFood={setOrderingFoodReservation}
                reviewedRating={reviewedReservations[res.id]}
                hasAdminReply={Boolean(reviewsByReservation[res.id]?.adminReply)}
                onOpenReviewDetail={
                  reviewsByReservation[res.id]
                    ? (r) =>
                        setViewingReview({
                          review: reviewsByReservation[r.id],
                          code: r.reservationCode,
                          branchName: r.branch?.name || 'Chi nhánh FoodHub',
                        })
                    : undefined
                }
                onOpenReview={(r) =>
                  setReviewTarget({
                    type: 'RESERVATION',
                    id: r.id,
                    code: r.reservationCode,
                    branchName: r.branch?.name || 'Chi nhánh FoodHub',
                  })
                }
              />
            ))}
          </div>
        );
      })()}

      {/* Detail Modal */}
      <ReservationDetailModal
        reservation={selectedDetailReservation}
        isOpen={Boolean(selectedDetailReservation)}
        onClose={() => setSelectedDetailReservation(null)}
        onOpenQR={(res) => {
          setSelectedDetailReservation(null);
          setSelectedQRReservation(res);
        }}
        onOpenTableQR={(res) => {
          setSelectedDetailReservation(null);
          setSelectedTableQR(buildTableQrTarget(res));
        }}
        onOrderFood={(res) => {
          setSelectedDetailReservation(null);
          setOrderingFoodReservation(res);
        }}
      />

      {/* QR Check-in Modal */}
      <ReservationQRModal
        reservation={selectedQRReservation}
        isOpen={Boolean(selectedQRReservation)}
        onClose={() => setSelectedQRReservation(null)}
      />

      {/* QR Gọi món tại bàn Modal */}
      <TableQRModal
        table={selectedTableQR}
        isOpen={Boolean(selectedTableQR)}
        onClose={() => setSelectedTableQR(null)}
      />

      {/* Order Food Modal */}
      <OrderFoodModal
        reservation={orderingFoodReservation}
        isOpen={Boolean(orderingFoodReservation)}
        onClose={() => setOrderingFoodReservation(null)}
        onSuccess={() => fetchReservations()}
      />

      {/* Confirm Cancel Modal */}
      <ConfirmModal
        isOpen={Boolean(cancellingReservation)}
        title="Xác nhận hủy đặt bàn"
        message={
          cancellingReservation
            ? `Bạn có chắc chắn muốn hủy lượt đặt bàn #${cancellingReservation.reservationCode} tại "${cancellingReservation.branch?.name || 'Chi nhánh'}" vào lúc ${cancellingReservation.reservationTime}? Thao tác này không thể hoàn tác.`
            : ''
        }
        confirmText="Hủy đặt bàn"
        cancelText="Giữ lại"
        type="danger"
        isLoading={isCancelling}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancellingReservation(null)}
      />

      {/* Review Modal */}
      <ReviewModal
        target={reviewTarget}
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        onSuccess={(created) => {
          if (created.reservationId) {
            const reservationId = created.reservationId;
            setReviewedReservations((prev) => ({
              ...prev,
              [reservationId]: created.overallRating,
            }));
            setReviewsByReservation((prev) => ({
              ...prev,
              [reservationId]: created,
            }));
          } else {
            fetchReviewedMap();
          }
        }}
      />

      {/* View Review & Restaurant Reply Modal */}
      <ReviewDetailModal
        target={viewingReview}
        isOpen={Boolean(viewingReview)}
        onClose={() => setViewingReview(null)}
      />
    </motion.div>
  );
};

