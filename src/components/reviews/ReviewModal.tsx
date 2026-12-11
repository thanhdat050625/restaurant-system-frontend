import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Star, UtensilsCrossed, Sparkles, Headphones, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../ui/Modal';
import { reviewService } from '../../services/reviewService';
import { IReview } from '../../types/review.type';

export interface ReviewTarget {
  type: 'RESERVATION' | 'PICKUP';
  id: string;
  code: string;
  branchName: string;
}

interface ReviewModalProps {
  target: ReviewTarget | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (review: IReview) => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Rất chưa hài lòng',
  2: 'Chưa hài lòng',
  3: 'Bình thường',
  4: 'Hài lòng',
  5: 'Rất hài lòng',
};

interface StarRowProps {
  label: string;
  icon: React.ReactNode;
  value: number;
  onChange: (val: number) => void;
}

const StarRow: React.FC<StarRowProps> = ({ label, icon, value, onChange }) => {
  const [hovered, setHovered] = useState<number>(0);
  const display = hovered || value;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
        <span className="text-primary">{icon}</span>
        <span>{label}</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1" onMouseLeave={() => setHovered(0)}>
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onMouseEnter={() => setHovered(star)}
              onClick={() => onChange(star)}
              aria-label={`${label}: ${star} sao`}
              className="p-0.5 transition-transform hover:scale-110 cursor-pointer"
            >
              <Star
                size={22}
                className={
                  star <= display
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-slate-300 dark:text-slate-600'
                }
              />
            </button>
          ))}
        </div>
        <span className="text-xs font-medium text-amber-600 dark:text-amber-400 min-w-[105px] text-right">
          {RATING_LABELS[display]}
        </span>
      </div>
    </div>
  );
};

export const ReviewModal: React.FC<ReviewModalProps> = ({
  target,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [foodRating, setFoodRating] = useState(5);
  const [ambianceRating, setAmbianceRating] = useState(5);
  const [serviceRating, setServiceRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFoodRating(5);
      setAmbianceRating(5);
      setServiceRating(5);
      setComment('');
    }
  }, [isOpen, target?.id]);

  if (!target) return null;

  const overallPreview = Math.round(((foodRating + ambianceRating + serviceRating) / 3) * 10) / 10;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const created = await reviewService.createReview({
        reservationId: target.type === 'RESERVATION' ? target.id : undefined,
        pickupOrderId: target.type === 'PICKUP' ? target.id : undefined,
        foodRating,
        ambianceRating,
        serviceRating,
        comment: comment.trim() || undefined,
      });
      toast.success('Cảm ơn bạn đã gửi đánh giá trải nghiệm.');
      onSuccess?.(created);
      onClose();
    } catch (err: unknown) {
      const msg =
        axios.isAxiosError<{ message?: string }>(err) && err.response?.data?.message
          ? err.response.data.message
          : 'Không thể gửi đánh giá. Vui lòng thử lại.';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Đánh giá trải nghiệm"
      subtitle={`${target.branchName} • Mã đơn #${target.code}`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60">
          <div>
            <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
              Điểm đánh giá tổng thể
            </p>
            <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80">
              Tính trung bình từ 3 tiêu chí bên dưới
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-extrabold text-2xl">
            <Star size={24} className="fill-amber-400 text-amber-400" />
            <span>{overallPreview.toFixed(1)}</span>
            <span className="text-xs font-semibold text-amber-700/70 dark:text-amber-400/70">/ 5</span>
          </div>
        </div>

        <div className="space-y-2.5">
          <StarRow
            label="Chất lượng món ăn"
            icon={<UtensilsCrossed size={16} />}
            value={foodRating}
            onChange={setFoodRating}
          />
          <StarRow
            label="Không gian nhà hàng"
            icon={<Sparkles size={16} />}
            value={ambianceRating}
            onChange={setAmbianceRating}
          />
          <StarRow
            label="Chất lượng phục vụ"
            icon={<Headphones size={16} />}
            value={serviceRating}
            onChange={setServiceRating}
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="review-comment"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            Nhận xét chi tiết (không bắt buộc)
          </label>
          <textarea
            id="review-comment"
            rows={4}
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Chia sẻ cảm nhận về món ăn, không gian và thái độ phục vụ tại chi nhánh..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary resize-none"
          />
          <div className="text-right text-[11px] text-slate-400">{comment.length}/1000</div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-primary hover:bg-primary-dark disabled:opacity-60 transition-colors inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Send size={15} />
            <span>{isSubmitting ? 'Đang gửi...' : 'Gửi đánh giá'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
