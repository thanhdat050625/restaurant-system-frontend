import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { statisticsService } from '../../../services/admin/statisticsService';
import {
  IRevenueStatistics,
  RevenueDatePreset,
  RevenueGroupBy,
} from '../../../types/admin/statistics.type';

function formatVnDateInput(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function getPresetRange(preset: Exclude<RevenueDatePreset, 'custom'>): {
  fromDate: string;
  toDate: string;
} {
  const now = new Date();
  const toDate = formatVnDateInput(now);
  if (preset === 'this_month') {
    return { fromDate: `${toDate.slice(0, 7)}-01`, toDate };
  }
  const daysBack = preset === '7d' ? 6 : 29;
  const start = new Date(now.getTime() - daysBack * 86_400_000);
  return { fromDate: formatVnDateInput(start), toDate };
}

export function useRevenueStats() {
  const initialRange = getPresetRange('this_month');
  const [preset, setPreset] = useState<RevenueDatePreset>('this_month');
  const [fromDate, setFromDate] = useState<string>(initialRange.fromDate);
  const [toDate, setToDate] = useState<string>(initialRange.toDate);
  const [branchId, setBranchId] = useState<string>('');
  const [groupBy, setGroupBy] = useState<RevenueGroupBy>('day');
  const [stats, setStats] = useState<IRevenueStatistics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const fetchRevenue = useCallback(
    async (isManualRefresh = false) => {
      if (!fromDate || !toDate || fromDate > toDate) {
        return;
      }
      try {
        if (isManualRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        const res = await statisticsService.getRevenueStatistics({
          fromDate,
          toDate,
          ...(branchId !== '' ? { branchId } : {}),
          groupBy,
        });
        setStats(res.data);
      } catch (error) {
        console.error('Error fetching revenue statistics:', error);
        toast.error('Không thể tải dữ liệu thống kê doanh thu');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [fromDate, toDate, branchId, groupBy],
  );

  useEffect(() => {
    fetchRevenue();
  }, [fetchRevenue]);

  const applyPreset = useCallback((nextPreset: RevenueDatePreset) => {
    setPreset(nextPreset);
    if (nextPreset === 'custom') return;
    const range = getPresetRange(nextPreset);
    setFromDate(range.fromDate);
    setToDate(range.toDate);
  }, []);

  const updateCustomRange = useCallback((nextFrom: string, nextTo: string) => {
    setPreset('custom');
    setFromDate(nextFrom);
    setToDate(nextTo);
  }, []);

  return {
    preset,
    fromDate,
    toDate,
    branchId,
    groupBy,
    stats,
    loading,
    refreshing,
    setBranchId,
    setGroupBy,
    applyPreset,
    updateCustomRange,
    refresh: () => fetchRevenue(true),
  };
}
