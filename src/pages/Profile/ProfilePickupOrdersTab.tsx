import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { ShoppingBag, Clock, Building2, QrCode, RefreshCw, Star, MessageSquareReply } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  pickupOrderService,
  extractPickupOrdersPage,
} from '../../services/pickupOrderService';
import { reviewService } from '../../services/reviewService';
import { socketService } from '../../services/socketService';
import { useAuth } from '../../features/auth/AuthContext';
import { extractEntityByKey } from '../../features/notifications/notificationVisuals';
import { IPickupOrder, PickupOrderStatus } from '../../types/pickup-order.type';
import { formatPrice } from '../../utils/helpers';
import ConfirmModal from '../../components/ui/ConfirmModal';
import Modal from '../../components/ui/Modal';
import SafeImage from '../../components/common/SafeImage';
import { ReviewModal, ReviewTarget } from '../../components/reviews/ReviewModal';
import {
  ReviewDetailModal,
  ViewingReviewTarget,
} from '../../components/reviews/ReviewDetailModal';
import { IReview } from '../../types/review.type';

const PICKUP_STATUS_META: Record<PickupOrderStatus, { className: string; label: string }> = {
  PENDING: {
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    label: 'Chờ duyệt',
  },
  CONFIRMED: {
    className: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
    label: 'Đã tiếp nhận',
  },
  PREPARING: {
    className: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300',
    label: 'Bếp đang làm',
  },
  READY: {
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    label: 'Sẵn sàng lấy',
  },
  COMPLETED: {
    className: 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-gray-200',
    label: 'Đã lấy món',
  },
  CANCELLED: {
    className: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300',
    label: 'Đã hủy',
  },
};

const getPickupStatusMeta = (status: PickupOrderStatus) => {
  if (status in PICKUP_STATUS_META) {
    return PICKUP_STATUS_META[status];
  }
  return PICKUP_STATUS_META.PENDING;
};

const getPickupBranchAddress = (branch: IPickupOrder['branch']): string | undefined => {
  if (branch?.streetAddress) return branch.streetAddress;
  if (typeof branch?.address === 'string') return branch.address;
  return branch?.address?.detail;
};

interface PickupOrderCardProps {
  order: IPickupOrder;
  reviewedRating?: number;
  hasAdminReply?: boolean;
  onSelectQr: (order: IPickupOrder) => void;
  onSelectCancel: (order: IPickupOrder) => void;
  onSelectReview: (target: ReviewTarget) => void;
  onSelectViewReview?: (order: IPickupOrder) => void;
}

const PickupOrderCard: React.FC<PickupOrderCardProps> = ({
  order,
  reviewedRating,
  hasAdminReply,
  onSelectQr,
  onSelectCancel,
  onSelectReview,
  onSelectViewReview,
}) => {
  const statusMeta = getPickupStatusMeta(order.status);

  return (
    <div className="bg-white dark:bg-dark-surface rounded-2xl border border-light-border dark:border-dark-border p-5 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-mono font-bold text-sm text-primary bg-primary/10 px-2.5 py-1 rounded-lg">
          {order.orderCode}
        </span>
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${statusMeta.className}`}>
          {statusMeta.label}
        </span>
      </div>

      <div>
        <h3 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-1.5">
          <Building2 size={14} className="text-primary" />
          <span>{order.branch?.name}</span>
        </h3>
        <p className="text-xs text-gray-400">{getPickupBranchAddress(order.branch)}</p>
      </div>

      <div className="p-3 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 rounded-xl text-xs flex items-center justify-between text-amber-900 dark:text-amber-300">
        <div className="flex items-center gap-1.5 font-semibold">
          <Clock size={14} className="text-amber-600" />
          <span>Hẹn lấy:</span>
        </div>
        <span className="font-bold">
          {order.pickupTime} — {new Date(order.pickupDate).toLocaleDateString('vi-VN')}
        </span>
      </div>

      {/* Items */}
      <div className="space-y-1 text-xs text-gray-600 dark:text-gray-300">
        {(order.items || []).map((item) => (
          <div key={item.id} className="flex justify-between">
            <span>
              {item.quantity}x {item.menuItem?.name}
            </span>
            <span className="font-semibold">{formatPrice(Number(item.subtotal))}</span>
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-gray-100 dark:border-dark-border flex justify-between items-center text-xs">
        <span className="text-gray-500">Tổng tiền:</span>
        <span className="font-extrabold text-sm text-primary">
          {formatPrice(Number(order.totalAmount))}
        </span>
      </div>

      {/* Action buttons */}
      <div className="pt-2 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onSelectQr(order)}
          className="flex-1 py-2 px-3 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <QrCode size={14} />
          <span>Mã nhận hàng</span>
        </button>

        {order.canCancel && (
          <button
            type="button"
            onClick={() => onSelectCancel(order)}
            className="py-2 px-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Hủy đơn
          </button>
        )}

        {order.status === 'COMPLETED' &&
          (reviewedRating ? (
            <button
              type="button"
              onClick={() => onSelectViewReview?.(order)}
              disabled={!onSelectViewReview}
              title="Xem đánh giá của bạn và phản hồi từ nhà hàng"
              className="py-2 px-3 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-default"
            >
              <Star size={13} className="fill-amber-400 text-amber-400" />
              <span>{reviewedRating.toFixed(1)} ★</span>
              {hasAdminReply && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/15 text-primary">
                  <MessageSquareReply size={10} />
                  Đã phản hồi
                </span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                onSelectReview({
                  type: 'PICKUP',
                  id: order.id,
                  code: order.orderCode,
                  branchName: order.branch?.name || 'Chi nhánh FoodHub',
                })
              }
              className="py-2 px-3 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Star size={13} />
              <span>Đánh giá</span>
            </button>
          ))}
      </div>
    </div>
  );
};

export const ProfilePickupOrdersTab: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState<IPickupOrder[]>([]);
  const [loading, setLoading] = useState(true);

  // QR Modal
  const [selectedQrOrder, setSelectedQrOrder] = useState<IPickupOrder | null>(null);

  // Cancel Modal
  const [cancelTarget, setCancelTarget] = useState<IPickupOrder | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  // Review state
  const [reviewedPickupOrders, setReviewedPickupOrders] = useState<Record<string, number>>({});
  const [reviewsByPickup, setReviewsByPickup] = useState<Record<string, IReview>>({});
  const [reviewTarget, setReviewTarget] = useState<ReviewTarget | null>(null);
  const [viewingReview, setViewingReview] = useState<ViewingReviewTarget | null>(null);

  const fetchReviewedMap = useCallback(async () => {
    try {
      const data = await reviewService.getMyReviews({ page: 1, limit: 100 });
      setReviewedPickupOrders(data?.reviewedPickupOrders || {});
      const map: Record<string, IReview> = {};
      for (const item of data?.items || []) {
        if (item.pickupOrderId) {
          map[item.pickupOrderId] = item;
        }
      }
      setReviewsByPickup(map);
    } catch {
      setReviewedPickupOrders({});
      setReviewsByPickup({});
    }
  }, []);

  useEffect(() => {
    fetchReviewedMap();
  }, [fetchReviewedMap]);

  const handledCodeRef = useRef<string | null>(null);
  const ordersRef = useRef<IPickupOrder[]>([]);
  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  const fetchMyOrders = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await pickupOrderService.getMyPickupOrders({ limit: 50 });
      const { items } = extractPickupOrdersPage(res);
      setOrders(items);
    } catch {
      setOrders([]);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyOrders(true);
  }, [fetchMyOrders]);

  // Mở modal mã nhận hàng khi khách bấm vào thông báo đơn mang về (?tab=pickup-orders&code=PU-...)
  useEffect(() => {
    const codeParam = searchParams.get('code')?.trim();
    if (!codeParam) {
      handledCodeRef.current = null;
      return;
    }
    if (loading) return;

    const clearCodeParam = () => {
      const next = new URLSearchParams(searchParams);
      next.delete('code');
      setSearchParams(next, { replace: true });
    };

    const matched = ordersRef.current.find((o) => o.orderCode === codeParam);
    if (matched) {
      setSelectedQrOrder(matched);
      clearCodeParam();
      return;
    }

    if (handledCodeRef.current === codeParam) return;
    handledCodeRef.current = codeParam;

    pickupOrderService
      .getPickupOrderById(codeParam)
      .then((res) => {
        const found = extractEntityByKey<IPickupOrder>(res, 'orderCode');
        if (found) {
          setSelectedQrOrder(found);
        } else {
          toast.error('Không tìm thấy đơn mang về tương ứng.');
        }
      })
      .catch(() => {
        toast.error('Không tìm thấy đơn mang về tương ứng.');
      })
      .finally(() => {
        clearCodeParam();
      });
  }, [searchParams, setSearchParams, loading]);

  // Lắng nghe cập nhật đơn mang về theo thời gian thực qua kênh user:${user.id}
  useEffect(() => {
    if (!user?.id) return;

    socketService.connect(user.id);

    const handleOrderCreated = () => {
      fetchMyOrders(false);
    };

    const handleOrderStatusChanged = () => {
      fetchMyOrders(false);
    };

    socketService.on('pickupOrder:created', handleOrderCreated);
    socketService.on('pickupOrder:statusChanged', handleOrderStatusChanged);

    return () => {
      socketService.off('pickupOrder:created', handleOrderCreated);
      socketService.off('pickupOrder:statusChanged', handleOrderStatusChanged);
    };
  }, [user?.id, fetchMyOrders]);

  const handleCancelOrder = async () => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    try {
      await pickupOrderService.cancelPickupOrder(cancelTarget.id);
      toast.success('Hủy đơn hàng mang về thành công.');
      setCancelTarget(null);
      fetchMyOrders(false);
    } catch (err: unknown) {
      const message =
        axios.isAxiosError<{ message?: string }>(err) && err.response?.data?.message
          ? err.response.data.message
          : 'Không thể hủy đơn.';
      toast.error(message);
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <ShoppingBag className="text-primary" size={22} />
            <span>Đơn Đặt Món Mang Về</span>
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Danh sách các đơn đặt món mang về hẹn giờ ghé lấy tại chi nhánh
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchMyOrders(true)}
          disabled={loading}
          className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-dark-border dark:hover:bg-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>Làm mới</span>
        </button>
      </div>

      {(() => {
        if (loading) {
          return (
            <div className="p-12 text-center text-gray-400 text-xs">
              Đang tải danh sách đơn mang về...
            </div>
          );
        }
        if (orders.length === 0) {
          return (
            <div className="p-12 text-center bg-white dark:bg-dark-surface rounded-2xl border border-light-border dark:border-dark-border">
              <ShoppingBag size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
              <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200">
                Chưa có đơn đặt mang về nào
              </h3>
              <p className="text-xs text-gray-400 mt-1">
                Bạn có thể chọn món tại Thực đơn và chọn giờ đến lấy để tiết kiệm thời gian chờ đợi.
              </p>
            </div>
          );
        }
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {orders.map((order) => (
              <PickupOrderCard
                key={order.id}
                order={order}
                reviewedRating={reviewedPickupOrders[order.id]}
                hasAdminReply={Boolean(reviewsByPickup[order.id]?.adminReply)}
                onSelectQr={setSelectedQrOrder}
                onSelectCancel={setCancelTarget}
                onSelectReview={setReviewTarget}
                onSelectViewReview={
                  reviewsByPickup[order.id]
                    ? (o) =>
                        setViewingReview({
                          review: reviewsByPickup[o.id],
                          code: o.orderCode,
                          branchName: o.branch?.name || 'Chi nhánh FoodHub',
                        })
                    : undefined
                }
              />
            ))}
          </div>
        );
      })()}

      {/* Modal QR Code nhận món */}
      <Modal
        isOpen={!!selectedQrOrder}
        onClose={() => setSelectedQrOrder(null)}
        title="Mã Nhận Món Tại Quầy"
      >
        {selectedQrOrder && (
          <div className="text-center space-y-4 p-2">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Vui lòng xuất trình mã này cho nhân viên chi nhánh <strong>{selectedQrOrder.branch?.name}</strong> để nhận món nhanh chóng.
            </p>

            <div className="p-6 bg-white border border-gray-200 dark:border-slate-700 rounded-2xl inline-block shadow-inner">
              <SafeImage
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                  selectedQrOrder.qrPayload ?? selectedQrOrder.orderCode,
                )}`}
                alt="QR Code"
                fallbackType="qr"
                className="w-48 h-48 mx-auto"
              />
            </div>

            <div className="space-y-1">
              <span className="text-xs text-gray-400 font-medium">Mã Đơn Hàng</span>
              <p className="text-2xl font-mono font-extrabold text-primary tracking-wider">
                {selectedQrOrder.orderCode}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Khung giờ hẹn lấy: <strong>{selectedQrOrder.pickupTime}</strong>
              </p>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Confirm Cancel */}
      <ConfirmModal
        isOpen={!!cancelTarget}
        title="Xác nhận hủy đơn đặt món mang về"
        message={`Bạn có chắc muốn hủy đơn #${cancelTarget?.orderCode}?`}
        confirmText="Hủy đơn"
        cancelText="Đóng"
        type="danger"
        isLoading={isCancelling}
        onConfirm={handleCancelOrder}
        onClose={() => setCancelTarget(null)}
      />

      {/* Modal Đánh giá đơn mang về */}
      <ReviewModal
        target={reviewTarget}
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        onSuccess={(created) => {
          if (created.pickupOrderId) {
            const pickupOrderId = created.pickupOrderId;
            setReviewedPickupOrders((prev) => ({
              ...prev,
              [pickupOrderId]: created.overallRating,
            }));
            setReviewsByPickup((prev) => ({
              ...prev,
              [pickupOrderId]: created,
            }));
          } else {
            fetchReviewedMap();
          }
        }}
      />

      {/* Modal xem đánh giá và phản hồi từ nhà hàng */}
      <ReviewDetailModal
        target={viewingReview}
        isOpen={Boolean(viewingReview)}
        onClose={() => setViewingReview(null)}
      />
    </div>
  );
};
