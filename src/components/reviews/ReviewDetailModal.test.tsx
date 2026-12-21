import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ReviewDetailModal } from './ReviewDetailModal';
import type { IReview } from '../../types/review.type';

const baseReview: IReview = {
  id: 'rev-1',
  userId: 'u-1',
  branchId: 'b-1',
  reservationId: 'res-1',
  foodRating: 4,
  ambianceRating: 5,
  serviceRating: 4,
  overallRating: 4.3,
  comment: 'Món ngon và không gian thoáng',
  isVisible: true,
  createdAt: '2026-12-21T13:39:42.257Z',
  updatedAt: '2026-12-21T13:45:00.000Z',
};

describe('ReviewDetailModal', () => {
  it('renders customer ratings, comment, and restaurant reply when available', () => {
    const onClose = vi.fn();
    render(
      <ReviewDetailModal
        isOpen
        onClose={onClose}
        target={{
          review: {
            ...baseReview,
            adminReply: 'Cảm ơn quý khách đã ghé thăm FoodHub!',
            adminRepliedAt: '2026-12-21T14:00:00.000Z',
          },
          code: 'RES-20261221-TEST',
          branchName: 'Chi nhánh Bến Nghé',
        }}
      />,
    );

    expect(screen.getByText('Đánh giá của bạn')).toBeInTheDocument();
    expect(screen.getByText('4.3')).toBeInTheDocument();
    expect(screen.getByText('Món ngon và không gian thoáng')).toBeInTheDocument();
    expect(screen.getByText('Cảm ơn quý khách đã ghé thăm FoodHub!')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows waiting message when the restaurant has not replied yet', () => {
    render(
      <ReviewDetailModal
        isOpen
        onClose={vi.fn()}
        target={{
          review: { ...baseReview, comment: null, adminReply: null, adminRepliedAt: null },
          code: 'PU-20261221-01',
          branchName: 'Chi nhánh Landmark 81',
        }}
      />,
    );

    expect(screen.getByText('Bạn không để lại nhận xét chi tiết.')).toBeInTheDocument();
    expect(screen.getByText('Nhà hàng chưa phản hồi đánh giá này.')).toBeInTheDocument();
  });
});
