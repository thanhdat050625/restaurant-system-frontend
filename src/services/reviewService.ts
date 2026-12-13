import apiClient from './api';
import { cachedRequest, invalidateCacheByPrefix } from '../utils/requestCache';
import {
  CreateReviewPayload,
  IAdminReviewsResponse,
  IBranchRatingSummary,
  IBranchReviewsResponse,
  IMyReviewsResponse,
  IReview,
  ModerateReviewPayload,
  QueryAdminReviewsParams,
} from '../types/review.type';

const unwrapData = <T>(res: unknown): T => {
  const payload = res as { data?: { data?: T } | T };
  if (payload?.data && typeof payload.data === 'object' && 'data' in payload.data) {
    return (payload.data as { data: T }).data;
  }
  if (payload?.data !== undefined) {
    return payload.data as T;
  }
  return res as T;
};

const REVIEW_SUMMARY_CACHE_TTL_MS = 45_000;

export const reviewService = {
  async createReview(payload: CreateReviewPayload): Promise<IReview> {
    const res = await apiClient.post('/reviews', payload);
    invalidateCacheByPrefix('reviews:');
    return unwrapData<IReview>(res);
  },

  async getMyReviews(params?: { page?: number; limit?: number }): Promise<IMyReviewsResponse> {
    const res = await apiClient.get('/reviews/my', { params });
    return unwrapData<IMyReviewsResponse>(res);
  },

  async getBranchSummaries(): Promise<Record<string, IBranchRatingSummary>> {
    const res = await cachedRequest('reviews:branch-summaries', REVIEW_SUMMARY_CACHE_TTL_MS, () =>
      apiClient.get('/reviews/branch-summaries'),
    );
    return unwrapData<Record<string, IBranchRatingSummary>>(res) || {};
  },

  async getBranchReviews(
    branchId: string,
    params?: { page?: number; limit?: number },
  ): Promise<IBranchReviewsResponse> {
    const res = await apiClient.get(`/reviews/branch/${branchId}`, { params });
    return unwrapData<IBranchReviewsResponse>(res);
  },

  async getAdminReviews(params?: QueryAdminReviewsParams): Promise<IAdminReviewsResponse> {
    const res = await apiClient.get('/reviews/admin', { params });
    return unwrapData<IAdminReviewsResponse>(res);
  },

  async moderateReview(id: string, payload: ModerateReviewPayload): Promise<IReview> {
    const res = await apiClient.patch(`/reviews/admin/${id}`, payload);
    invalidateCacheByPrefix('reviews:');
    return unwrapData<IReview>(res);
  },

  async deleteReview(id: string): Promise<{ deletedId: string }> {
    const res = await apiClient.delete(`/reviews/admin/${id}`);
    invalidateCacheByPrefix('reviews:');
    return unwrapData<{ deletedId: string }>(res);
  },
};
