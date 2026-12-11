import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import {
  Star,
  Search,
  Eye,
  EyeOff,
  MessageSquareReply,
  Trash2,
  RefreshCw,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { reviewService } from '../../../services/reviewService';
import { branchService } from '../../../services/admin/branchService';
import { IBranch } from '../../../types/admin/branch.type';
import { IAdminReviewsSummary, IReview } from '../../../types/review.type';
import Modal from '../../../components/ui/Modal';
import ConfirmModal from '../../../components/ui/ConfirmModal';
import SafeImage from '../../../components/common/SafeImage';

const DEFAULT_SUMMARY: IAdminReviewsSummary = {
  totalReviews: 0,
  visibleReviews: 0,
  hiddenReviews: 0,
  repliedReviews: 0,
  averageRating: 0,
};

const AdminReviews: React.FC = () => {
  const [reviews, setReviews] = useState<IReview[]>([]);
  const [summary, setSummary] = useState<IAdminReviewsSummary>(DEFAULT_SUMMARY);
  const [branches, setBranches] = useState<IBranch[]>([]);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [branchId, setBranchId] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<'ALL' | 'VISIBLE' | 'HIDDEN'>('ALL');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const [replyTarget, setReplyTarget] = useState<IReview | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isSavingReply, setIsSavingReply] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<IReview | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    branchService
      .getBranches({ limit: 100 })
      .then((res) => {
        const raw = (res as { data?: { data?: unknown } | unknown })?.data;
        const payload =
          raw && typeof raw === 'object' && 'data' in raw
            ? (raw as { data: unknown }).data
            : raw;
        const items = Array.isArray(payload)
          ? (payload as IBranch[])
          : ((payload as { items?: IBranch[] })?.items ?? []);
        setBranches(items);
      })
      .catch(() => setBranches([]));
  }, []);

  const fetchReviews = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await reviewService.getAdminReviews({
        page,
        limit: 10,
        branchId: branchId || undefined,
        isVisible:
          visibilityFilter === 'ALL' ? undefined : visibilityFilter === 'VISIBLE',
        search: search.trim() || undefined,
      });
      setReviews(res.items || []);
      setSummary(res.summary || DEFAULT_SUMMARY);
      setTotalPages(Math.max(1, res.meta?.totalPages || 1));
    } catch {
      toast.error('Không thể tải danh sách đánh giá khách hàng.');
      setReviews([]);
    } finally {
      setIsLoading(false);
    }
  }, [page, branchId, visibilityFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchReviews();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchReviews]);

  const handleToggleVisibility = async (review: IReview) => {
    try {
      await reviewService.moderateReview(review.id, { isVisible: !review.isVisible });
      toast.success(
        review.isVisible ? 'Đã ẩn đánh giá khỏi trang công khai.' : 'Đã hiển thị lại đánh giá.',
      );
      fetchReviews();
    } catch (err: unknown) {
      const msg =
        axios.isAxiosError<{ message?: string }>(err) && err.response?.data?.message
          ? err.response.data.message
          : 'Không thể cập nhật trạng thái hiển thị.';
      toast.error(msg);
    }
  };

  const handleOpenReply = (review: IReview) => {
    setReplyTarget(review);
    setReplyText(review.adminReply || '');
  };

  const handleSaveReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTarget) return;
    setIsSavingReply(true);
    try {
      await reviewService.moderateReview(replyTarget.id, { adminReply: replyText.trim() });
      toast.success(replyText.trim() ? 'Đã lưu phản hồi đánh giá.' : 'Đã xóa phản hồi.');
      setReplyTarget(null);
      fetchReviews();
    } catch (err: unknown) {
      const msg =
        axios.isAxiosError<{ message?: string }>(err) && err.response?.data?.message
          ? err.response.data.message
          : 'Không thể lưu phản hồi.';
      toast.error(msg);
    } finally {
      setIsSavingReply(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await reviewService.deleteReview(deleteTarget.id);
      toast.success('Đã xóa đánh giá thành công.');
      setDeleteTarget(null);
      fetchReviews();
    } catch {
      toast.error('Không thể xóa đánh giá.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý Đánh giá Khách hàng</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Theo dõi điểm đánh giá món ăn, không gian, phục vụ và phản hồi thực khách toàn chuỗi
          </p>
        </div>
        <button
          type="button"
          onClick={fetchReviews}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors shadow-xs cursor-pointer"
        >
          <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Tổng số đánh giá</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{summary.totalReviews}</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Điểm trung bình toàn chuỗi</p>
          <div className="flex items-center gap-1.5 mt-1">
            <Star size={20} className="fill-amber-400 text-amber-400" />
            <span className="text-2xl font-bold text-gray-900">
              {summary.averageRating.toFixed(1)}
            </span>
            <span className="text-xs text-gray-400">/ 5.0</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Đã phản hồi</p>
          <div className="flex items-center gap-1.5 mt-1">
            <CheckCircle2 size={18} className="text-emerald-600" />
            <span className="text-2xl font-bold text-emerald-700">{summary.repliedReviews}</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Đang ẩn</p>
          <p className="text-2xl font-bold text-rose-600 mt-1">{summary.hiddenReviews}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Tìm theo tên khách, chi nhánh hoặc nội dung nhận xét..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>

        <select
          value={branchId}
          onChange={(e) => {
            setPage(1);
            setBranchId(e.target.value);
          }}
          className="px-3.5 py-2 rounded-xl border border-gray-200 text-sm bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        >
          <option value="">Tất cả chi nhánh</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        <select
          value={visibilityFilter}
          onChange={(e) => {
            setPage(1);
            setVisibilityFilter(e.target.value as 'ALL' | 'VISIBLE' | 'HIDDEN');
          }}
          className="px-3.5 py-2 rounded-xl border border-gray-200 text-sm bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        >
          <option value="ALL">Mọi trạng thái</option>
          <option value="VISIBLE">Đang hiển thị</option>
          <option value="HIDDEN">Đang ẩn</option>
        </select>
      </div>

      {/* Review List */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-sm text-gray-400">
            Đang tải danh sách đánh giá...
          </div>
        ) : reviews.length === 0 ? (
          <div className="p-12 text-center">
            <Star size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sm font-semibold text-gray-700">Chưa có đánh giá nào phù hợp</p>
            <p className="text-xs text-gray-400 mt-1">
              Đánh giá mới từ khách hàng sau khi hoàn tất đơn sẽ hiển thị tại đây.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {reviews.map((review) => {
              const userName = review.user?.fullName || 'Khách hàng';
              const avatarFallback = `https://ui-avatars.com/api/?name=${encodeURIComponent(userName)}&background=FF6B35&color=fff&bold=true`;
              const orderCode =
                review.reservation?.reservationCode || review.pickupOrder?.orderCode;
              const orderTypeLabel = review.reservation ? 'Đặt bàn' : 'Mang về';

              return (
                <div key={review.id} className="p-5 space-y-3 hover:bg-gray-50/60 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <SafeImage
                        src={review.user?.avatar}
                        fallbackSrc={avatarFallback}
                        fallbackType="avatar"
                        alt={userName}
                        className="w-10 h-10 rounded-full object-cover border border-gray-200 shrink-0"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-gray-900">{userName}</span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                            <Star size={12} className="fill-amber-500 text-amber-500" />
                            {review.overallRating.toFixed(1)}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              review.isVisible
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {review.isVisible ? 'Hiển thị' : 'Đang ẩn'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 mt-1">
                          <span className="inline-flex items-center gap-1 font-medium text-gray-700">
                            <Building2 size={12} className="text-primary" />
                            {review.branch?.name}
                          </span>
                          {orderCode && (
                            <span className="font-mono text-gray-600">
                              {orderTypeLabel} #{orderCode}
                            </span>
                          )}
                          <span>{new Date(review.createdAt).toLocaleString('vi-VN')}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenReply(review)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/20 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <MessageSquareReply size={14} />
                        <span>{review.adminReply ? 'Sửa phản hồi' : 'Phản hồi'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleVisibility(review)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {review.isVisible ? <EyeOff size={14} /> : <Eye size={14} />}
                        <span>{review.isVisible ? 'Ẩn' : 'Hiện'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(review)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Xóa đánh giá"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {/* 3 Sub-ratings */}
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700">
                      Món ăn: <strong>{review.foodRating}/5</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700">
                      Không gian: <strong>{review.ambianceRating}/5</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700">
                      Phục vụ: <strong>{review.serviceRating}/5</strong>
                    </span>
                  </div>

                  {review.comment && (
                    <p className="text-sm text-gray-700 leading-relaxed">{review.comment}</p>
                  )}

                  {review.adminReply && (
                    <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 text-xs text-gray-700 space-y-1">
                      <p className="font-semibold text-primary">Phản hồi từ FoodHub:</p>
                      <p>{review.adminReply}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
            <span>
              Trang <strong>{page}</strong> / {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-50 hover:bg-gray-50 cursor-pointer"
              >
                Trước
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-50 hover:bg-gray-50 cursor-pointer"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Reply Modal */}
      <Modal
        isOpen={Boolean(replyTarget)}
        onClose={() => setReplyTarget(null)}
        title="Phản hồi đánh giá khách hàng"
        subtitle={
          replyTarget
            ? `${replyTarget.user?.fullName || 'Khách hàng'} • ${replyTarget.branch?.name || ''}`
            : ''
        }
        size="md"
      >
        <form onSubmit={handleSaveReply} className="space-y-4">
          {replyTarget?.comment && (
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-600">
              <span className="font-semibold text-gray-800 block mb-1">Nhận xét của khách:</span>
              {replyTarget.comment}
            </div>
          )}
          <div>
            <label
              htmlFor="admin-reply-input"
              className="block text-xs font-semibold text-gray-700 mb-1.5"
            >
              Nội dung phản hồi (để trống nếu muốn xóa phản hồi)
            </label>
            <textarea
              id="admin-reply-input"
              rows={4}
              maxLength={1000}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Cảm ơn quý khách đã ghé thăm và góp ý cho chi nhánh..."
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReplyTarget(null)}
              disabled={isSavingReply}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSavingReply}
              className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-primary hover:bg-primary-dark disabled:opacity-60 cursor-pointer"
            >
              {isSavingReply ? 'Đang lưu...' : 'Lưu phản hồi'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa đánh giá"
        message="Bạn có chắc chắn muốn xóa vĩnh viễn đánh giá này không? Thao tác không thể hoàn tác."
        confirmText="Xóa đánh giá"
        cancelText="Hủy"
        type="danger"
        isLoading={isDeleting}
      />
    </div>
  );
};

export default AdminReviews;
