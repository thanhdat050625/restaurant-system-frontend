import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { extractEntityByKey } from '../../features/notifications/notificationVisuals';
import { pickupOrderService } from '../../services/pickupOrderService';
import { IPickupOrder, PickupOrderStatus } from '../../types/pickup-order.type';
import {
  getPickupApiErrorMessage,
  parsePickupVerifyCode,
  PICKUP_STATUS_CONFIG,
} from './pickupOrderHelpers';

interface UsePickupOrderWorkflowOptions {
  orders: IPickupOrder[];
  loading: boolean;
  waitForLoading?: boolean;
  cancelReason?: string;
  verifyErrorFallback: string;
  onRefresh: () => Promise<void> | void;
  onOrderDeepLinked: (order: IPickupOrder) => void;
}

export function usePickupOrderWorkflow({
  orders,
  loading,
  waitForLoading = true,
  cancelReason,
  verifyErrorFallback,
  onRefresh,
  onOrderDeepLinked,
}: UsePickupOrderWorkflowOptions) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedOrder, setSelectedOrder] = useState<IPickupOrder | null>(null);
  const [cancelOrderTarget, setCancelOrderTarget] = useState<IPickupOrder | null>(null);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [verifyCodeInput, setVerifyCodeInput] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isScanModalOpen, setIsScanModalOpen] = useState<boolean>(false);
  const [confirmPaymentTarget, setConfirmPaymentTarget] = useState<IPickupOrder | null>(null);
  const [isConfirmingPayment, setIsConfirmingPayment] = useState<boolean>(false);

  const handledCodeRef = useRef<string | null>(null);
  const ordersRef = useRef<IPickupOrder[]>([]);
  const onOrderDeepLinkedRef = useRef(onOrderDeepLinked);

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  useEffect(() => {
    onOrderDeepLinkedRef.current = onOrderDeepLinked;
  }, [onOrderDeepLinked]);

  useEffect(() => {
    const codeParam = searchParams.get('code')?.trim();
    if (!codeParam) {
      handledCodeRef.current = null;
      return;
    }
    if (waitForLoading && loading) return;

    const clearCodeParam = () => {
      const next = new URLSearchParams(searchParams);
      next.delete('code');
      setSearchParams(next, { replace: true });
    };

    const matched = ordersRef.current.find((o) => o.orderCode === codeParam);
    if (matched) {
      onOrderDeepLinkedRef.current(matched);
      setSelectedOrder(matched);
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
          onOrderDeepLinkedRef.current(found);
          setSelectedOrder(found);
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
  }, [searchParams, setSearchParams, waitForLoading, loading]);

  const handleUpdateStatus = async (orderId: string, newStatus: PickupOrderStatus) => {
    setUpdatingOrderId(orderId);
    try {
      await pickupOrderService.updatePickupOrderStatus(orderId, newStatus);
      const statusLabel = PICKUP_STATUS_CONFIG[newStatus]?.label ?? newStatus;
      toast.success(`Cập nhật đơn sang "${statusLabel}" thành công!`);
      await onRefresh();
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
    } catch (err: unknown) {
      toast.error(getPickupApiErrorMessage(err, 'Không thể cập nhật trạng thái đơn.'));
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelOrderTarget) return;
    const target = cancelOrderTarget;
    setIsCancelling(true);
    try {
      await pickupOrderService.cancelPickupOrder(target.id, cancelReason);
      toast.success(`Đã hủy đơn hàng #${target.orderCode}`);
      setCancelOrderTarget(null);
      await onRefresh();
      if (selectedOrder?.id === target.id) {
        setSelectedOrder((prev) =>
          prev
            ? {
                ...prev,
                status: 'CANCELLED',
                ...(cancelReason ? { cancelledReason: cancelReason } : {}),
              }
            : null,
        );
      }
    } catch (err: unknown) {
      toast.error(getPickupApiErrorMessage(err, 'Không thể hủy đơn hàng.'));
    } finally {
      setIsCancelling(false);
    }
  };

  const handleVerifyCode = async (codeOverride?: string) => {
    const raw = codeOverride !== undefined ? codeOverride : verifyCodeInput;
    const code = parsePickupVerifyCode(raw);

    if (!code) {
      toast.error('Vui lòng nhập hoặc quét mã nhận hàng');
      return;
    }
    setIsVerifying(true);
    try {
      const res = await pickupOrderService.verifyPickupCode(code);
      const updated = res?.data;
      toast.success(`Xác minh mã ${code} thành công! Đã hoàn tất giao món cho khách.`);
      setVerifyCodeInput('');
      await onRefresh();
      if (updated) setSelectedOrder(updated);
    } catch (err: unknown) {
      toast.error(getPickupApiErrorMessage(err, verifyErrorFallback));
    } finally {
      setIsVerifying(false);
    }
  };

  const handleConfirmCashPayment = async () => {
    if (!confirmPaymentTarget) return;
    const target = confirmPaymentTarget;
    setIsConfirmingPayment(true);
    try {
      const res = await pickupOrderService.confirmCashPayment(target.id);
      const updated = res?.data;
      toast.success(`Đã xác nhận thu tiền mặt đơn #${target.orderCode}!`);
      setConfirmPaymentTarget(null);
      await onRefresh();
      if (updated && selectedOrder?.id === target.id) {
        setSelectedOrder(updated);
      }
    } catch (err: unknown) {
      toast.error(getPickupApiErrorMessage(err, 'Không thể xác nhận thu tiền mặt.'));
    } finally {
      setIsConfirmingPayment(false);
    }
  };

  return {
    selectedOrder,
    setSelectedOrder,
    cancelOrderTarget,
    setCancelOrderTarget,
    isCancelling,
    updatingOrderId,
    verifyCodeInput,
    setVerifyCodeInput,
    isVerifying,
    isScanModalOpen,
    setIsScanModalOpen,
    confirmPaymentTarget,
    setConfirmPaymentTarget,
    isConfirmingPayment,
    handleUpdateStatus,
    handleConfirmCancel,
    handleVerifyCode,
    handleConfirmCashPayment,
  };
}
