import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './api';
import { reviewService } from './reviewService';
import { clearRequestCache } from '../utils/requestCache';

vi.mock('./api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

const mockedGet = vi.mocked(apiClient.get);
const mockedPost = vi.mocked(apiClient.post);
const mockedPatch = vi.mocked(apiClient.patch);
const mockedDelete = vi.mocked(apiClient.delete);

describe('reviewService', () => {
  beforeEach(() => {
    clearRequestCache();
    vi.clearAllMocks();
  });

  it('caches branch summaries and invalidates cache after create, moderate, and delete', async () => {
    mockedGet.mockResolvedValueOnce({
      data: { 'b-1': { averageRating: 4.8, totalReviews: 12 } },
    });
    const first = await reviewService.getBranchSummaries();
    const second = await reviewService.getBranchSummaries();
    expect(first).toEqual({ 'b-1': { averageRating: 4.8, totalReviews: 12 } });
    expect(second).toEqual(first);
    expect(mockedGet).toHaveBeenCalledTimes(1);

    mockedPost.mockResolvedValueOnce({ data: { data: { id: 'rev-1', overallRating: 5 } } });
    const created = await reviewService.createReview({
      reservationId: 'res-1',
      foodRating: 5,
      ambianceRating: 5,
      serviceRating: 5,
      comment: 'Món ngon',
    });
    expect(created).toEqual({ id: 'rev-1', overallRating: 5 });

    mockedGet.mockResolvedValueOnce({
      data: { 'b-1': { averageRating: 4.9, totalReviews: 13 } },
    });
    const refreshed = await reviewService.getBranchSummaries();
    expect(refreshed).toEqual({ 'b-1': { averageRating: 4.9, totalReviews: 13 } });
    expect(mockedGet).toHaveBeenCalledTimes(2);

    mockedPatch.mockResolvedValueOnce({ id: 'rev-1', isVisible: false });
    expect(await reviewService.moderateReview('rev-1', { isVisible: false })).toEqual({
      id: 'rev-1',
      isVisible: false,
    });

    mockedDelete.mockResolvedValueOnce({ data: { deletedId: 'rev-1' } });
    expect(await reviewService.deleteReview('rev-1')).toEqual({ deletedId: 'rev-1' });
  });

  it('fetches my reviews, branch reviews, and admin reviews with query params', async () => {
    mockedGet
      .mockResolvedValueOnce({ data: { items: [], meta: { page: 1 } } })
      .mockResolvedValueOnce({ data: { items: [{ id: 'r-1' }] } })
      .mockResolvedValueOnce({ data: { items: [{ id: 'r-2' }] } });

    await reviewService.getMyReviews({ page: 1, limit: 10 });
    await reviewService.getBranchReviews('b-1', { page: 2, limit: 5 });
    await reviewService.getAdminReviews({ page: 1, limit: 20, branchId: 'b-1' });

    expect(mockedGet).toHaveBeenNthCalledWith(1, '/reviews/my', {
      params: { page: 1, limit: 10 },
    });
    expect(mockedGet).toHaveBeenNthCalledWith(2, '/reviews/branch/b-1', {
      params: { page: 2, limit: 5 },
    });
    expect(mockedGet).toHaveBeenNthCalledWith(3, '/reviews/admin', {
      params: { page: 1, limit: 20, branchId: 'b-1' },
    });
  });
});
