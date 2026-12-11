import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Utensils,
  ShoppingBag,
  Receipt,
  Calendar,
  BarChart3,
  CreditCard,
  Award,
  Building2,
} from 'lucide-react';
import { IBranch } from '../../../types/admin/branch.type';
import {
  IRevenueStatistics,
  IRevenueTimelinePoint,
  RevenueDatePreset,
  RevenueGroupBy,
  RevenuePaymentMethod,
} from '../../../types/admin/statistics.type';
import { formatPrice } from '../../../utils/helpers';
import SafeImage from '../../../components/common/SafeImage';

interface RevenueOverviewSectionProps {
  branches: IBranch[];
  preset: RevenueDatePreset;
  fromDate: string;
  toDate: string;
  branchId: string;
  groupBy: RevenueGroupBy;
  stats: IRevenueStatistics | null;
  loading: boolean;
  onApplyPreset: (preset: RevenueDatePreset) => void;
  onCustomRangeChange: (from: string, to: string) => void;
  onBranchChange: (branchId: string) => void;
  onGroupByChange: (groupBy: RevenueGroupBy) => void;
}

const PRESET_OPTIONS: Array<{ value: RevenueDatePreset; label: string }> = [
  { value: 'this_month', label: 'Tháng này' },
  { value: '7d', label: '7 ngày' },
  { value: '30d', label: '30 ngày' },
  { value: 'custom', label: 'Tùy chọn' },
];

const PAYMENT_METHOD_META: Record<
  RevenuePaymentMethod,
  { label: string; barClass: string; badgeClass: string }
> = {
  CASH: {
    label: 'Tiền mặt',
    barClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  MOMO: {
    label: 'Ví MoMo',
    barClass: 'bg-pink-500',
    badgeClass: 'bg-pink-50 text-pink-700 border-pink-200',
  },
  SEPAY: {
    label: 'Chuyển khoản SePay',
    barClass: 'bg-sky-500',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  OTHER: {
    label: 'Phương thức khác',
    barClass: 'bg-gray-500',
    badgeClass: 'bg-gray-50 text-gray-700 border-gray-200',
  },
};

function formatCompactVnd(value: number): string {
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}tỷ`;
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}tr`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}k`;
  }
  return String(value);
}

function formatDisplayDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export const RevenueOverviewSection: React.FC<RevenueOverviewSectionProps> = ({
  branches,
  preset,
  fromDate,
  toDate,
  branchId,
  groupBy,
  stats,
  loading,
  onApplyPreset,
  onCustomRangeChange,
  onBranchChange,
  onGroupByChange,
}) => {
  const [hoveredPoint, setHoveredPoint] = useState<IRevenueTimelinePoint | null>(null);

  const summary = stats?.summary;
  const timeline = useMemo(() => stats?.timeline ?? [], [stats]);
  const byBranch = useMemo(() => stats?.byBranch ?? [], [stats]);
  const byPaymentMethod = useMemo(() => stats?.byPaymentMethod ?? [], [stats]);
  const topItems = useMemo(() => stats?.topItems ?? [], [stats]);

  const maxBarValue = useMemo(() => {
    const peak = timeline.reduce((max, pt) => (pt.totalRevenue > max ? pt.totalRevenue : max), 0);
    return peak > 0 ? peak : 1;
  }, [timeline]);

  const hasInvalidCustomRange = Boolean(fromDate && toDate && fromDate > toDate);
  const labelStride = timeline.length > 18 ? Math.ceil(timeline.length / 10) : 1;

  return (
    <section className="space-y-4">
      {/* Filter Toolbar */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-xs p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
            <BarChart3 size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">Thống Kê Doanh Thu</h3>
            <p className="text-xs text-gray-500">
              Kỳ từ {formatDisplayDate(fromDate)} đến {formatDisplayDate(toDate)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Presets */}
          <div className="inline-flex rounded-lg bg-gray-100 p-0.5">
            {PRESET_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onApplyPreset(opt.value)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  preset === opt.value
                    ? 'bg-white text-orange-600 shadow-xs font-semibold'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Custom Date Inputs */}
          {preset === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs">
              <Calendar size={14} className="text-gray-400" />
              <input
                type="date"
                value={fromDate}
                max={toDate}
                onChange={(e) => onCustomRangeChange(e.target.value, toDate)}
                className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs text-gray-700 bg-white focus:outline-none focus:border-orange-400"
                aria-label="Từ ngày"
              />
              <span className="text-gray-400">-</span>
              <input
                type="date"
                value={toDate}
                min={fromDate}
                onChange={(e) => onCustomRangeChange(fromDate, e.target.value)}
                className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs text-gray-700 bg-white focus:outline-none focus:border-orange-400"
                aria-label="Đến ngày"
              />
            </div>
          )}

          {/* Branch Filter */}
          <select
            value={branchId}
            onChange={(e) => onBranchChange(e.target.value)}
            aria-label="Lọc theo chi nhánh"
            className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 bg-white focus:outline-none focus:border-orange-400 cursor-pointer"
          >
            <option value="">Tất cả chi nhánh</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          {/* Group By Toggle */}
          <div className="inline-flex rounded-lg border border-gray-200 overflow-hidden text-xs">
            <button
              type="button"
              onClick={() => onGroupByChange('day')}
              className={`px-2.5 py-1.5 font-medium cursor-pointer transition-colors ${
                groupBy === 'day'
                  ? 'bg-orange-50 text-orange-600 font-semibold'
                  : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              Theo ngày
            </button>
            <button
              type="button"
              onClick={() => onGroupByChange('month')}
              className={`px-2.5 py-1.5 font-medium border-l border-gray-200 cursor-pointer transition-colors ${
                groupBy === 'month'
                  ? 'bg-orange-50 text-orange-600 font-semibold'
                  : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              Theo tháng
            </button>
          </div>
        </div>
      </div>

      {hasInvalidCustomRange && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3.5 py-2.5 rounded-lg">
          Ngày bắt đầu không được lớn hơn ngày kết thúc.
        </div>
      )}

      {/* 4 Revenue KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600">
              <Wallet size={20} />
            </div>
            {!loading && summary && (
              summary.growthPercent === null ? (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                  Kỳ trước: 0đ
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    summary.growthPercent >= 0
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {summary.growthPercent >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                  {summary.growthPercent >= 0 ? '+' : ''}
                  {summary.growthPercent}%
                </span>
              )
            )}
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mt-3">
            Tổng Doanh Thu Thực Thu
          </p>
          <p className="text-2xl font-extrabold text-gray-900 mt-1">
            {loading ? (
              <span className="inline-block w-28 h-7 bg-gray-200 rounded animate-pulse" />
            ) : (
              formatPrice(summary?.totalRevenue ?? 0)
            )}
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
              <Utensils size={20} />
            </div>
            {!loading && summary && summary.depositRevenue > 0 && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                +{formatCompactVnd(summary.depositRevenue)} cọc giữ chỗ
              </span>
            )}
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mt-3">
            Tại Bàn & Đặt Bàn
          </p>
          <p className="text-2xl font-extrabold text-gray-900 mt-1">
            {loading ? (
              <span className="inline-block w-28 h-7 bg-gray-200 rounded animate-pulse" />
            ) : (
              formatPrice((summary?.dineInRevenue ?? 0) + (summary?.depositRevenue ?? 0))
            )}
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
              <ShoppingBag size={20} />
            </div>
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mt-3">
            Đơn Mang Về
          </p>
          <p className="text-2xl font-extrabold text-gray-900 mt-1">
            {loading ? (
              <span className="inline-block w-28 h-7 bg-gray-200 rounded animate-pulse" />
            ) : (
              formatPrice(summary?.pickupRevenue ?? 0)
            )}
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
              <Receipt size={20} />
            </div>
            {!loading && summary && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                {summary.totalOrders} giao dịch
              </span>
            )}
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mt-3">
            Giá Trị Đơn Trung Bình
          </p>
          <p className="text-2xl font-extrabold text-gray-900 mt-1">
            {loading ? (
              <span className="inline-block w-28 h-7 bg-gray-200 rounded animate-pulse" />
            ) : (
              formatPrice(summary?.averageOrderValue ?? 0)
            )}
          </p>
        </div>
      </div>

      {/* Revenue Timeline Chart */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-xs p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-gray-900">Biểu Đồ Doanh Thu Theo Thời Gian</h4>
            <p className="text-xs text-gray-500">
              Di chuột vào từng cột để xem chi tiết Tại bàn, Mang về và Tiền cọc
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-orange-500" /> Tại bàn
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" /> Mang về
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-400" /> Cọc giữ chỗ
            </span>
          </div>
        </div>

        {hoveredPoint && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-bold text-gray-900">{hoveredPoint.label}</span>
            <span className="text-gray-700">
              Tổng: <strong>{formatPrice(hoveredPoint.totalRevenue)}</strong>
            </span>
            <span className="text-orange-600">Tại bàn: {formatPrice(hoveredPoint.dineInRevenue)}</span>
            <span className="text-emerald-600">Mang về: {formatPrice(hoveredPoint.pickupRevenue)}</span>
            <span className="text-amber-600">Cọc: {formatPrice(hoveredPoint.depositRevenue)}</span>
            <span className="text-gray-500">({hoveredPoint.orderCount} giao dịch)</span>
          </div>
        )}

        {loading ? (
          <div className="h-56 flex items-center justify-center text-sm text-gray-400">
            Đang tổng hợp biểu đồ doanh thu...
          </div>
        ) : timeline.length === 0 || (summary?.totalRevenue ?? 0) === 0 ? (
          <div className="h-44 flex items-center justify-center text-sm text-gray-400 border border-dashed border-gray-200 rounded-xl">
            Chưa có doanh thu phát sinh trong khoảng thời gian đã chọn.
          </div>
        ) : (
          <div className="flex gap-2 pt-2">
            {/* Y-Axis Scale */}
            <div className="w-12 h-48 flex flex-col justify-between text-[11px] text-gray-400 text-right pr-1 shrink-0">
              <span>{formatCompactVnd(maxBarValue)}</span>
              <span>{formatCompactVnd(Math.round(maxBarValue / 2))}</span>
              <span>0đ</span>
            </div>

            {/* Bars Container */}
            <div className="flex-1 overflow-x-auto pb-1">
              <div
                className="h-48 flex items-end gap-1 border-b border-l border-gray-200 px-1.5 pt-2"
                style={{ minWidth: timeline.length > 20 ? `${timeline.length * 22}px` : '100%' }}
              >
                {timeline.map((pt) => {
                  const totalHeightPct = (pt.totalRevenue / maxBarValue) * 100;
                  const dinePct = pt.totalRevenue > 0 ? (pt.dineInRevenue / pt.totalRevenue) * 100 : 0;
                  const pickupPct = pt.totalRevenue > 0 ? (pt.pickupRevenue / pt.totalRevenue) * 100 : 0;
                  const depositPct = pt.totalRevenue > 0 ? (pt.depositRevenue / pt.totalRevenue) * 100 : 0;

                  return (
                    <div
                      key={pt.period}
                      onMouseEnter={() => setHoveredPoint(pt)}
                      onMouseLeave={() => setHoveredPoint(null)}
                      className="flex-1 h-full flex flex-col justify-end items-center group cursor-pointer min-w-[14px]"
                    >
                      <div
                        className="w-full max-w-[34px] rounded-t-sm overflow-hidden flex flex-col-reverse transition-opacity group-hover:opacity-85"
                        style={{
                          height: pt.totalRevenue > 0 ? `${Math.max(4, totalHeightPct)}%` : '2px',
                          backgroundColor: pt.totalRevenue > 0 ? 'transparent' : '#e5e7eb',
                        }}
                      >
                        {pt.totalRevenue > 0 && (
                          <>
                            {dinePct > 0 && (
                              <div className="w-full bg-orange-500" style={{ height: `${dinePct}%` }} />
                            )}
                            {pickupPct > 0 && (
                              <div className="w-full bg-emerald-500" style={{ height: `${pickupPct}%` }} />
                            )}
                            {depositPct > 0 && (
                              <div className="w-full bg-amber-400" style={{ height: `${depositPct}%` }} />
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* X-Axis Labels */}
              <div
                className="flex gap-1 px-1.5 pt-1.5"
                style={{ minWidth: timeline.length > 20 ? `${timeline.length * 22}px` : '100%' }}
              >
                {timeline.map((pt, idx) => (
                  <div key={pt.period} className="flex-1 text-center text-[10px] text-gray-500 truncate min-w-[14px]">
                    {idx % labelStride === 0 || idx === timeline.length - 1 ? pt.label : ''}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Breakdown Panels: Branches + Payment Methods & Top Selling Items */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-100 shadow-xs p-4 space-y-4">
          {/* Revenue by Branch */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Building2 size={17} className="text-orange-600" />
              <h4 className="text-sm font-bold text-gray-900">Doanh Thu Theo Chi Nhánh</h4>
            </div>
            {loading ? (
              <div className="text-xs text-gray-400 py-4">Đang tải...</div>
            ) : byBranch.length === 0 ? (
              <div className="text-xs text-gray-400 py-3">Chưa có số liệu chi nhánh trong kỳ này.</div>
            ) : (
              <div className="space-y-2.5">
                {byBranch.map((item) => (
                  <div key={item.branchId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-medium text-gray-800 truncate">{item.branchName}</span>
                      <span className="text-gray-700 font-semibold shrink-0">
                        {formatPrice(item.revenue)}{' '}
                        <span className="text-gray-400 font-normal">({item.sharePercent}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-orange-500 rounded-full transition-all duration-300"
                        style={{ width: `${Math.min(100, item.sharePercent)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-gray-100 pt-3.5">
            <div className="flex items-center gap-2 mb-3">
              <CreditCard size={17} className="text-sky-600" />
              <h4 className="text-sm font-bold text-gray-900">Theo Phương Thức Thanh Toán</h4>
            </div>
            {loading ? (
              <div className="text-xs text-gray-400 py-3">Đang tải...</div>
            ) : (
              <div className="space-y-2.5">
                {byPaymentMethod.map((item) => {
                  const meta = PAYMENT_METHOD_META[item.method];
                  return (
                    <div key={item.method} className="space-y-1">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className={`px-2 py-0.5 rounded-md border font-medium ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                        <span className="text-gray-700 font-semibold">
                          {formatPrice(item.amount)}{' '}
                          <span className="text-gray-400 font-normal">
                            ({item.sharePercent}% · {item.count} lượt)
                          </span>
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${meta.barClass}`}
                          style={{ width: `${Math.min(100, item.sharePercent)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Top Selling Items */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-xs p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Award size={17} className="text-amber-600" />
            <h4 className="text-sm font-bold text-gray-900">Top Món Bán Chạy Trong Kỳ</h4>
          </div>
          {loading ? (
            <div className="text-xs text-gray-400 py-6 text-center">Đang tải...</div>
          ) : topItems.length === 0 ? (
            <div className="text-xs text-gray-400 py-6 text-center">
              Chưa có món ăn nào phát sinh doanh thu trong kỳ này.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-0.5">
              {topItems.map((item, idx) => (
                <div
                  key={item.menuItemId}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-gray-100 bg-gray-50/50 gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-700 text-[11px] font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <SafeImage
                      src={item.imageUrl ?? undefined}
                      alt={item.name}
                      fallbackType="dish"
                      className="w-9 h-9 rounded-lg object-cover border border-gray-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-900 truncate">{item.name}</p>
                      <p className="text-[11px] text-gray-500 truncate">
                        {item.categoryName} · Đã bán {item.totalQuantity} phần
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-orange-600 shrink-0">
                    {formatPrice(item.totalRevenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
