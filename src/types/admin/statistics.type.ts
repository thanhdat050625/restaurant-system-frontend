export type RevenueGroupBy = 'day' | 'month';
export type RevenuePaymentMethod = 'CASH' | 'MOMO' | 'SEPAY' | 'OTHER';
export type RevenueDatePreset = 'this_month' | '7d' | '30d' | 'custom';

export interface IQueryRevenueParams {
  fromDate?: string;
  toDate?: string;
  branchId?: string;
  groupBy?: RevenueGroupBy;
}

export interface IRevenueTimelinePoint {
  period: string;
  label: string;
  totalRevenue: number;
  dineInRevenue: number;
  pickupRevenue: number;
  depositRevenue: number;
  orderCount: number;
}

export interface IBranchRevenueItem {
  branchId: string;
  branchName: string;
  revenue: number;
  orderCount: number;
  sharePercent: number;
}

export interface IPaymentMethodBreakdownItem {
  method: RevenuePaymentMethod;
  amount: number;
  count: number;
  sharePercent: number;
}

export interface ITopMenuItemStat {
  menuItemId: string;
  name: string;
  imageUrl: string | null;
  categoryName: string;
  totalQuantity: number;
  totalRevenue: number;
}

export interface IRevenueStatistics {
  range: {
    fromDate: string;
    toDate: string;
    groupBy: RevenueGroupBy;
    branchId: string | null;
  };
  summary: {
    totalRevenue: number;
    dineInRevenue: number;
    pickupRevenue: number;
    depositRevenue: number;
    totalOrders: number;
    averageOrderValue: number;
    previousPeriodRevenue: number;
    growthPercent: number | null;
  };
  timeline: IRevenueTimelinePoint[];
  byBranch: IBranchRevenueItem[];
  byPaymentMethod: IPaymentMethodBreakdownItem[];
  topItems: ITopMenuItemStat[];
}
