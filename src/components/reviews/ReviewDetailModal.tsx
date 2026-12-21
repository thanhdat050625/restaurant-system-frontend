import React from 'react';
import {
  Star,
  UtensilsCrossed,
  Sparkles,
  Headphones,
  MessageSquareReply,
  Clock,
} from 'lucide-react';
import Modal from '../ui/Modal';
import { IReview } from '../../types/review.type';

export interface ViewingReviewTarget {
  review: IReview;
  code: string;
  branchName: string;
}

interface ReviewDetailModalProps {
  target: ViewingReviewTarget | null;
  isOpen: boolean;
  onClose: () => void;
}

const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

export const ReviewDetailModal: React.FC<ReviewDetailModalProps> = ({
  target,
  isOpen,
  onClose,
}) => {
  if (!target) return null;

  const { review, code, branchName } = target;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Đánh giá của bạn"
      subtitle={`${branchName} • Mã đơn #${code}`}
      size="md"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
              Điểm đánh giá tổng thể
            </p>
            <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80 inline-flex items-center gap-1">
              <Clock size={12} />
              <span>Đã gửi lúc {formatDateTime(review.createdAt)}</span>
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-extrabold text-2xl">
            <Star size={24} className="fill-amber-400 text-amber-400" />
            <span>{review.overallRating.toFixed(1)}</span>
            <span className="text-xs font-semibold text-amber-700/70 dark:text-amber-400/70">
              / 5
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between sm:flex-col sm:items-start sm:gap-1">
            <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
              <UtensilsCrossed size={14} className="text-primary" />
              Món ăn
            </span>
            <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {review.foodRating}/5 sao
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between sm:flex-col sm:items-start sm:gap-1">
            <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
              <Sparkles size={14} className="text-primary" />
              Không gian
            </span>
            <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {review.ambianceRating}/5 sao
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between sm:flex-col sm:items-start sm:gap-1">
            <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
              <Headphones size={14} className="text-primary" />
              Phục vụ
            </span>
            <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {review.serviceRating}/5 sao
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Nhận xét của bạn
          </p>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            {review.comment ? (
              review.comment
            ) : (
              <span className="italic text-slate-400 dark:text-slate-500">
                Bạn không để lại nhận xét chi tiết.
              </span>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
            <MessageSquareReply size={14} className="text-primary" />
            <span>Phản hồi từ nhà hàng</span>
          </p>
          {review.adminReply ? (
            <div className="p-3.5 rounded-xl bg-primary/5 dark:bg-primary/10 border border-primary/25 space-y-1.5">
              <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line">
                {review.adminReply}
              </p>
              {review.adminRepliedAt && (
                <p className="text-[11px] text-primary/80">
                  Phản hồi lúc {formatDateTime(review.adminRepliedAt)}
                </p>
              )}
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 italic">
              Nhà hàng chưa phản hồi đánh giá này.
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </Modal>
  );
};
