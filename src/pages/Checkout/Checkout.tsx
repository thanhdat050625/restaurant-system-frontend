import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { motion as Motion } from 'framer-motion';
import {
  User,
  Clock,
  Banknote,
  CheckCircle2,
  Building2,
  AlertCircle,
  ShoppingBag,
  ArrowLeft,
  QrCode,
  CreditCard,
  Lock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageWrapper from '../../layouts/PageWrapper';
import { useCart } from '../../features/menu/CartContext';
import { useAuth } from '../../features/auth/AuthContext';
import { formatPrice } from '../../utils/helpers';
import { branchService } from '../../services/admin/branchService';
import { pickupOrderService } from '../../services/pickupOrderService';
import { IBranch } from '../../types/admin/branch.type';
import { ICreatePickupOrderRequest, IPickupOrder } from '../../types/pickup-order.type';
import { Select } from '../../components/ui/Select';

type CheckoutPaymentMethod = 'COD' | 'MOMO' | 'SEPAY';

interface CheckoutFormState {
  name: string;
  phone: string;
  email: string;
  notes: string;
}

const toLocalDateString = (d: Date): string => {
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
};

const getBranchDescription = (branch: IBranch): string | undefined => {
  if (branch.streetAddress) return branch.streetAddress;
  if (typeof branch.address === 'string') return branch.address;
  return branch.address?.detail;
};

const VN_PHONE_REGEX = /^(0|\+84)[35789]\d{8}$/;

const isValidVnPhone = (phone: string): boolean => {
  const normalized = phone.replace(/[\s.-]/g, '');
  return VN_PHONE_REGEX.test(normalized);
};

const getDayOfWeekFromDateString = (dateStr: string): number | null => {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [year, month, day] = parts;
  return new Date(year, month - 1, day).getDay();
};

const getCheckoutSubmitLabel = (
  isSubmitting: boolean,
  paymentMethod: CheckoutPaymentMethod,
  total: number,
): string => {
  if (isSubmitting) return 'Đang gửi đơn...';
  const formattedTotal = formatPrice(total);
  if (paymentMethod === 'MOMO') return `Thanh toán qua MoMo (${formattedTotal})`;
  if (paymentMethod === 'SEPAY') return `Thanh toán qua SePay (${formattedTotal})`;
  return `Đặt món (${formattedTotal})`;
};

const Checkout: React.FC = () => {
  const navigate = useNavigate();
  const { items, branchId: cartBranchId, branchName: cartBranchName, subtotal, total, clearCart } = useCart();
  const { user } = useAuth();
  const isBranchLocked = Boolean(cartBranchId);

  const [branches, setBranches] = useState<IBranch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>(cartBranchId ?? '');
  const [pickupDate, setPickupDate] = useState<string>(toLocalDateString(new Date()));
  const [pickupTime, setPickupTime] = useState<string>('');

  const [form, setForm] = useState<CheckoutFormState>({
    name: user?.fullName ?? '',
    phone: user?.phone ?? '',
    email: user?.email ?? '',
    notes: '',
  });

  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>('COD');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<IPickupOrder | null>(null);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      setForm((prev) => ({
        ...prev,
        name: prev.name || user.fullName || '',
        phone: prev.phone || user.phone || '',
        email: prev.email || user.email || '',
      }));
    }, 0);
    return () => clearTimeout(timer);
  }, [user]);

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const res = await branchService.getBranches({ limit: 100 });
        let list: IBranch[] = [];
        if (Array.isArray(res)) {
          list = res;
        } else if (Array.isArray(res?.data)) {
          list = res.data;
        }
        const activeBranches = list.filter((b) => b.status === 'ACTIVE');
        setBranches(activeBranches);
        setSelectedBranchId((current) => {
          if (cartBranchId) return cartBranchId;
          if (current && activeBranches.some((b) => b.id === current)) return current;
          return activeBranches[0]?.id ?? '';
        });
      } catch {
        setBranches([]);
      }
    };
    void fetchBranches();
  }, [cartBranchId]);

  useEffect(() => {
    if (!createdOrder && items.length === 0) {
      navigate('/cart', { replace: true });
    }
  }, [createdOrder, items.length, navigate]);

  const selectedBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId) ?? null,
    [branches, selectedBranchId],
  );

  const { timeSlots, isClosedDay } = useMemo(() => {
    if (!selectedBranch) return { timeSlots: [] as string[], isClosedDay: false };

    const dayOfWeek = getDayOfWeekFromDateString(pickupDate);
    const opHour =
      dayOfWeek !== null
        ? selectedBranch.operatingHours?.find((h) => h.dayOfWeek === dayOfWeek)
        : undefined;

    if (opHour && !opHour.isOpen) {
      return { timeSlots: [] as string[], isClosedDay: true };
    }

    const openTime = opHour?.openTime || selectedBranch.openingTime || '08:00';
    const closeTime = opHour?.closeTime || selectedBranch.closingTime || '22:00';

    const [openH, openM] = openTime.split(':').map(Number);
    const [closeH, closeM] = closeTime.split(':').map(Number);

    const openMinutes = openH * 60 + (openM || 0);
    const closeMinutes = closeH * 60 + (closeM || 0);

    const now = new Date();
    const isToday = pickupDate === toLocalDateString(now);
    const currentMinutes = now.getHours() * 60 + now.getMinutes() + 20;

    const slots: string[] = [];
    for (let m = openMinutes; m <= closeMinutes; m += 30) {
      if (isToday && m < currentMinutes) continue;
      const hStr = String(Math.floor(m / 60)).padStart(2, '0');
      const mStr = String(m % 60).padStart(2, '0');
      slots.push(`${hStr}:${mStr}`);
    }
    return { timeSlots: slots, isClosedDay: false };
  }, [selectedBranch, pickupDate]);

  useEffect(() => {
    if (timeSlots.length === 0 && pickupTime !== '') {
      const timer = setTimeout(() => {
        setPickupTime('');
      }, 0);
      return () => clearTimeout(timer);
    }
    if (timeSlots.length > 0 && (!pickupTime || !timeSlots.includes(pickupTime))) {
      const timer = setTimeout(() => {
        setPickupTime(timeSlots[0]);
      }, 0);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [timeSlots, pickupTime]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const effectiveBranchId = isBranchLocked && cartBranchId ? cartBranchId : selectedBranchId;
    if (!effectiveBranchId) {
      toast.error('Vui lòng chọn chi nhánh ghé lấy món');
      return;
    }
    if (!pickupDate || !pickupTime) {
      toast.error('Vui lòng chọn ngày và giờ hẹn ghé lấy món');
      return;
    }
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error('Vui lòng nhập họ tên và số điện thoại người nhận');
      return;
    }
    if (!isValidVnPhone(form.phone.trim())) {
      toast.error('Số điện thoại không hợp lệ (ví dụ: 0912345678)');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: ICreatePickupOrderRequest = {
        branchId: effectiveBranchId,
        pickupDate,
        pickupTime,
        customerName: form.name.trim(),
        customerPhone: form.phone.trim(),
        customerEmail: form.email.trim() || undefined,
        specialNotes: form.notes.trim() || undefined,
        paymentProvider: paymentMethod === 'COD' ? undefined : paymentMethod,
        items: items.map((i) => ({
          menuItemId: i.id,
          quantity: i.quantity || 1,
          note: i.selectedOption ? `Lựa chọn: ${i.selectedOption}` : undefined,
        })),
      };

      const res = await pickupOrderService.createPickupOrder(payload);
      const order = res?.data;
      clearCart();

      if (order?.payUrl) {
        toast.success('Đang chuyển hướng đến cổng thanh toán...');
        window.location.href = order.payUrl;
        return;
      }

      setCreatedOrder(order);
      toast.success('Đặt món mang về thành công!');
    } catch (err: unknown) {
      const msg =
        axios.isAxiosError<{ message?: string }>(err) && err.response?.data?.message
          ? err.response.data.message
          : 'Có lỗi xảy ra khi đặt món mang về.';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <PageWrapper>
        <section className="pt-32 pb-20 min-h-screen flex items-center justify-center bg-light dark:bg-dark">
          <Motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md w-full mx-4 bg-white dark:bg-dark-surface p-8 rounded-3xl shadow-card border border-light-border dark:border-dark-border text-center"
          >
            <div className="w-20 h-20 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 size={44} className="text-success" />
            </div>
            <h2 className="text-2xl font-bold text-text-primary dark:text-white mb-2">
              Đặt Món Thành Công!
            </h2>
            <p className="text-xs text-text-secondary dark:text-text-light mb-4">
              Mã nhận hàng của bạn là{' '}
              <strong className="font-mono text-primary text-base">{createdOrder.orderCode}</strong>
            </p>

            <div className="p-4 bg-light-card dark:bg-dark-card rounded-2xl text-xs space-y-2 text-left mb-6 border border-light-border dark:border-dark-border">
              <p className="text-text-secondary dark:text-text-light">
                Chi nhánh nhận:{' '}
                <strong className="text-text-primary dark:text-white">{selectedBranch?.name}</strong>
              </p>
              <p className="text-text-secondary dark:text-text-light">
                Giờ hẹn lấy:{' '}
                <strong className="text-primary">
                  {createdOrder.pickupTime} ({new Date(createdOrder.pickupDate).toLocaleDateString('vi-VN')})
                </strong>
              </p>
              <p className="text-text-secondary dark:text-text-light">
                Tổng tiền thanh toán tại quầy:{' '}
                <strong className="text-text-primary dark:text-white">
                  {formatPrice(Number(createdOrder.totalAmount))}
                </strong>
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate(`/order/${createdOrder.id || createdOrder.orderCode}`)}
              className="w-full py-3.5 bg-primary hover:bg-primary-dark text-white font-bold text-xs rounded-xl transition-all shadow-glow cursor-pointer"
            >
              Theo dõi tiến trình chế biến &amp; Xem mã QR
            </button>
          </Motion.div>
        </section>
      </PageWrapper>
    );
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <PageWrapper>
      <section className="pt-28 pb-20 bg-light dark:bg-dark min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <Link
              to="/cart"
              className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-semibold mb-3 transition-colors"
            >
              <ArrowLeft size={15} />
              <span>Quay lại giỏ hàng</span>
            </Link>
            <h1 className="text-3xl font-bold text-text-primary dark:text-white font-[family-name:var(--font-heading)]">
              Xác Nhận Đặt Món Mang Về
            </h1>
            <p className="text-xs text-text-secondary dark:text-text-light mt-1">
              Chọn chi nhánh và khung giờ hẹn ghé lấy món để nhà hàng chuẩn bị sẵn sàng
            </p>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white dark:bg-dark-surface p-6 rounded-2xl border border-light-border dark:border-dark-border shadow-sm space-y-4">
                <h2 className="text-base font-bold text-text-primary dark:text-white flex items-center gap-2">
                  <Building2 size={18} className="text-primary" />
                  <span>Địa Điểm &amp; Khung Giờ Hẹn Lấy</span>
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-3">
                    <div className="flex items-center justify-between mb-1.5 gap-2">
                      <label className="block text-xs font-semibold text-text-secondary dark:text-text-light">
                        Chi nhánh ghé lấy món *
                      </label>
                      {isBranchLocked && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary">
                          <Lock size={11} />
                          <span>Cố định theo giỏ hàng</span>
                        </span>
                      )}
                    </div>
                    {isBranchLocked ? (
                      <div className="space-y-1.5">
                        <div className="flex items-start gap-3 px-3.5 py-3 rounded-xl bg-light-card dark:bg-dark-card border border-light-border dark:border-dark-border">
                          <Building2 size={18} className="text-primary shrink-0 mt-0.5" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-text-primary dark:text-white truncate">
                              {selectedBranch?.name || cartBranchName || 'Chi nhánh đã chọn'}
                            </p>
                            {selectedBranch && getBranchDescription(selectedBranch) && (
                              <p className="text-[11px] text-text-secondary dark:text-text-light mt-0.5">
                                {getBranchDescription(selectedBranch)}
                              </p>
                            )}
                          </div>
                          <Lock size={15} className="text-text-light shrink-0 mt-0.5" aria-hidden="true" />
                        </div>
                        <p className="text-[11px] text-text-secondary dark:text-text-light">
                          Chi nhánh được khóa theo các món trong giỏ hàng để đảm bảo đúng giá và tình trạng món.{' '}
                          <Link to="/menu" className="text-primary font-semibold hover:underline">
                            Quay lại Thực đơn để đổi chi nhánh
                          </Link>
                        </p>
                      </div>
                    ) : (
                      <Select
                        value={selectedBranchId}
                        onChange={setSelectedBranchId}
                        icon={Building2}
                        placeholder="Chọn chi nhánh ghé lấy món"
                        aria-label="Chi nhánh ghé lấy món"
                        options={branches.map((b) => ({
                          value: b.id,
                          label: b.name,
                          description: getBranchDescription(b),
                        }))}
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-text-secondary dark:text-text-light mb-1.5">
                      Ngày hẹn lấy *
                    </label>
                    <input
                      type="date"
                      min={toLocalDateString(new Date())}
                      value={pickupDate}
                      onChange={(e) => setPickupDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl text-text-primary dark:text-white outline-none focus:border-primary transition-colors cursor-pointer"
                      required
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-text-secondary dark:text-text-light mb-1.5">
                      Khung giờ hẹn ghé lấy *
                    </label>
                    {timeSlots.length === 0 ? (
                      <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 rounded-xl text-amber-800 dark:text-amber-300 text-xs flex items-center gap-1.5 border border-amber-200 dark:border-amber-900/40">
                        <AlertCircle size={14} />
                        <span>
                          {isClosedDay
                            ? 'Chi nhánh không mở cửa phục vụ vào ngày đã chọn. Vui lòng chọn ngày khác.'
                            : 'Đã hết khung giờ phục vụ trong ngày đã chọn.'}
                        </span>
                      </div>
                    ) : (
                      <Select
                        value={pickupTime}
                        onChange={setPickupTime}
                        icon={Clock}
                        placeholder="Chọn khung giờ hẹn lấy"
                        aria-label="Khung giờ hẹn ghé lấy"
                        options={timeSlots.map((slot) => ({ value: slot, label: slot }))}
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-dark-surface p-6 rounded-2xl border border-light-border dark:border-dark-border shadow-sm space-y-4">
                <h2 className="text-base font-bold text-text-primary dark:text-white flex items-center gap-2">
                  <User size={18} className="text-primary" />
                  <span>Thông Tin Người Nhận Món</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary dark:text-text-light mb-1.5">
                      Họ và tên *
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Nguyễn Văn A"
                      className="w-full px-4 py-2.5 text-xs bg-light-card dark:bg-dark-card border border-light-border dark:border-dark-border rounded-xl text-text-primary dark:text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-text-secondary dark:text-text-light mb-1.5">
                      Số điện thoại nhận hàng *
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      required
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="0912345678"
                      className="w-full px-4 py-2.5 text-xs bg-light-card dark:bg-dark-card border border-light-border dark:border-dark-border rounded-xl text-text-primary dark:text-white outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-text-secondary dark:text-text-light mb-1.5">
                      Email (không bắt buộc)
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="email@example.com"
                      className="w-full px-4 py-2.5 text-xs bg-light-card dark:bg-dark-card border border-light-border dark:border-dark-border rounded-xl text-text-primary dark:text-white outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-text-secondary dark:text-text-light mb-1.5">
                      Ghi chú đặc biệt cho nhà hàng
                    </label>
                    <textarea
                      name="notes"
                      rows={2}
                      value={form.notes}
                      onChange={handleChange}
                      placeholder="Ví dụ: Đóng gói hộp riêng, không cay..."
                      className="w-full px-4 py-2 text-xs bg-light-card dark:bg-dark-card border border-light-border dark:border-dark-border rounded-xl text-text-primary dark:text-white outline-none"
                    />
                  </div>
                </div>
              </div>

              <fieldset className="bg-white dark:bg-dark-surface p-6 rounded-2xl border border-light-border dark:border-dark-border shadow-sm space-y-3">
                <legend className="text-base font-bold text-text-primary dark:text-white flex items-center gap-2 mb-2 px-1">
                  <Banknote size={18} className="text-primary" />
                  <span>Phương Thức Thanh Toán</span>
                </legend>

                <div className="space-y-3">
                  <label
                    htmlFor="payment-cod"
                    className={`p-4 rounded-xl border flex items-center gap-3.5 cursor-pointer transition-all ${
                      paymentMethod === 'COD'
                        ? 'border-primary bg-primary/5 dark:bg-primary/10 ring-2 ring-primary/20'
                        : 'border-light-border dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-card'
                    }`}
                  >
                    <input
                      type="radio"
                      id="payment-cod"
                      name="paymentMethod"
                      value="COD"
                      checked={paymentMethod === 'COD'}
                      onChange={() => setPaymentMethod('COD')}
                      className="accent-primary w-4 h-4 cursor-pointer"
                    />
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                      <Banknote size={20} />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-bold text-text-primary dark:text-white">
                        Thanh toán trực tiếp tại quầy khi nhận món
                      </p>
                      <p className="text-[11px] text-text-secondary dark:text-text-light">
                        Tiền mặt, quẹt thẻ POS hoặc chuyển khoản tại quầy thu ngân chi nhánh
                      </p>
                    </div>
                  </label>

                  <label
                    htmlFor="payment-momo"
                    className={`p-4 rounded-xl border flex items-center gap-3.5 cursor-pointer transition-all ${
                      paymentMethod === 'MOMO'
                        ? 'border-[#A50064] bg-[#A50064]/5 dark:bg-[#A50064]/10 ring-2 ring-[#A50064]/20'
                        : 'border-light-border dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-card'
                    }`}
                  >
                    <input
                      type="radio"
                      id="payment-momo"
                      name="paymentMethod"
                      value="MOMO"
                      checked={paymentMethod === 'MOMO'}
                      onChange={() => setPaymentMethod('MOMO')}
                      className="accent-[#A50064] w-4 h-4 cursor-pointer"
                    />
                    <div className="w-10 h-10 rounded-xl bg-[#A50064]/10 flex items-center justify-center text-[#A50064] shrink-0 font-extrabold text-xs">
                      <QrCode size={20} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-text-primary dark:text-white">
                          Ví điện tử MoMo
                        </p>
                        <span className="text-[10px] font-bold text-[#A50064] bg-[#A50064]/10 px-2 py-0.5 rounded-full">
                          Khuyên dùng
                        </span>
                      </div>
                      <p className="text-[11px] text-text-secondary dark:text-text-light">
                        Quét mã QR MoMo, Thẻ ATM nội địa hoặc Thẻ quốc tế (Visa/Mastercard)
                      </p>
                    </div>
                  </label>

                  <label
                    htmlFor="payment-sepay"
                    className={`p-4 rounded-xl border flex items-center gap-3.5 cursor-pointer transition-all ${
                      paymentMethod === 'SEPAY'
                        ? 'border-[#0052cc] bg-[#0052cc]/5 dark:bg-[#0052cc]/10 ring-2 ring-[#0052cc]/20'
                        : 'border-light-border dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-card'
                    }`}
                  >
                    <input
                      type="radio"
                      id="payment-sepay"
                      name="paymentMethod"
                      value="SEPAY"
                      checked={paymentMethod === 'SEPAY'}
                      onChange={() => setPaymentMethod('SEPAY')}
                      className="accent-[#0052cc] w-4 h-4 cursor-pointer"
                    />
                    <div className="w-10 h-10 rounded-xl bg-[#0052cc]/10 flex items-center justify-center text-[#0052cc] shrink-0 font-extrabold text-xs">
                      <CreditCard size={20} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-text-primary dark:text-white">
                          Cổng thanh toán SePay
                        </p>
                        <span className="text-[10px] font-bold text-[#0052cc] bg-[#0052cc]/10 px-2 py-0.5 rounded-full">
                          VietQR / Thẻ
                        </span>
                      </div>
                      <p className="text-[11px] text-text-secondary dark:text-text-light">
                        Quét mã VietQR ngân hàng, NAPAS hoặc Thẻ quốc tế Visa/Mastercard
                      </p>
                    </div>
                  </label>
                </div>
              </fieldset>
            </div>

            <div className="lg:col-span-1">
              <div className="sticky top-28 bg-white dark:bg-dark-surface p-6 rounded-2xl shadow-card border border-light-border dark:border-dark-border space-y-4">
                <h3 className="text-base font-bold text-text-primary dark:text-white flex items-center gap-2">
                  <ShoppingBag size={18} className="text-primary" />
                  <span>Tóm Tắt Đơn Hàng ({items.length} món)</span>
                </h3>

                <div className="divide-y divide-gray-100 dark:divide-dark-border max-h-60 overflow-y-auto pr-1">
                  {items.map((item, idx) => (
                    <div key={idx} className="py-2.5 flex justify-between items-center text-xs">
                      <div>
                        <p className="font-semibold text-text-primary dark:text-white">
                          {item.quantity}x {item.name}
                        </p>
                        {item.selectedOption && (
                          <p className="text-[11px] text-text-secondary dark:text-text-light italic">
                            {item.selectedOption}
                          </p>
                        )}
                      </div>
                      <span className="font-bold text-text-primary dark:text-white">
                        {formatPrice((item.price + (item.selectedOptionPrice || 0)) * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-light-border dark:border-dark-border space-y-2 text-xs">
                  <div className="flex justify-between text-text-secondary dark:text-text-light">
                    <span>Tạm tính</span>
                    <span className="font-medium text-text-primary dark:text-white">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-text-secondary dark:text-text-light">
                    <span>Phí đóng gói mang về</span>
                    <span className="font-bold text-success">Miễn phí</span>
                  </div>
                  <div className="pt-2 border-t border-light-border dark:border-dark-border flex justify-between items-baseline">
                    <span className="font-bold text-sm text-text-primary dark:text-white">Tổng cộng</span>
                    <span className="text-xl font-extrabold text-primary">{formatPrice(total)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || timeSlots.length === 0}
                  className="w-full py-4 bg-primary hover:bg-primary-dark text-white font-bold text-xs rounded-full transition-all hover:scale-[1.02] shadow-glow cursor-pointer disabled:opacity-50"
                >
                  {getCheckoutSubmitLabel(isSubmitting, paymentMethod, total)}
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>
    </PageWrapper>
  );
};

export default Checkout;
