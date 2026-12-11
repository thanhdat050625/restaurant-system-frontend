export interface IReviewUser {
  id: string;
  fullName: string;
  avatar?: string | null;
}

export interface IReviewBranch {
  id: string;
  name: string;
}

export interface IReview {
  id: string;
  userId: string;
  branchId: string;
  reservationId?: string | null;
  pickupOrderId?: string | null;
  foodRating: number;
  ambianceRating: number;
  serviceRating: number;
  overallRating: number;
  comment?: string | null;
  isVisible: boolean;
  adminReply?: string | null;
  adminRepliedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  user?: IReviewUser;
  branch?: IReviewBranch;
  reservation?: {
    id: string;
    reservationCode: string;
    reservationDate: string;
  } | null;
  pickupOrder?: {
    id: string;
    orderCode: string;
    pickupDate: string;
  } | null;
}

export interface IBranchRatingSummary {
  averageRating: number;
  reviewCount: number;
}

export interface IBranchReviewStats {
  totalReviews: number;
  averageRating: number;
  foodAverage: number;
  ambianceAverage: number;
  serviceAverage: number;
  distribution: Record<number, number>;
}

export interface IBranchReviewsResponse {
  branch: IReviewBranch;
  summary: IBranchReviewStats;
  items: IReview[];
  meta: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface IMyReviewsResponse {
  items: IReview[];
  reviewedReservations: Record<string, number>;
  reviewedPickupOrders: Record<string, number>;
  meta: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface IAdminReviewsSummary {
  totalReviews: number;
  visibleReviews: number;
  hiddenReviews: number;
  repliedReviews: number;
  averageRating: number;
}

export interface IAdminReviewsResponse {
  summary: IAdminReviewsSummary;
  items: IReview[];
  meta: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface CreateReviewPayload {
  reservationId?: string;
  pickupOrderId?: string;
  foodRating: number;
  ambianceRating: number;
  serviceRating: number;
  comment?: string;
}

export interface ModerateReviewPayload {
  isVisible?: boolean;
  adminReply?: string;
}

export interface QueryAdminReviewsParams {
  page?: number;
  limit?: number;
  branchId?: string;
  minRating?: number;
  isVisible?: boolean;
  search?: string;
}
