import React from 'react';
import { RefreshCw } from 'lucide-react';
import {
  useDashboardStats,
  useRevenueStats,
  DashboardStatCards,
  BranchTableSummary,
  FeaturedItemsList,
  RevenueOverviewSection,
} from '../../../features/dashboard';

const Dashboard: React.FC = () => {
  const {
    branches,
    tables,
    tableTypes,
    categories,
    menuItems,
    activeBranchesCount,
    activeMenuItemsCount,
    featuredMenuItems,
    tablesPerBranch,
    loading,
    refreshing,
    refresh,
  } = useDashboardStats();

  const {
    preset,
    fromDate,
    toDate,
    branchId,
    groupBy,
    stats: revenueStats,
    loading: revenueLoading,
    refreshing: revenueRefreshing,
    setBranchId,
    setGroupBy,
    applyPreset,
    updateCustomRange,
    refresh: refreshRevenue,
  } = useRevenueStats();

  const handleRefreshAll = () => {
    void refresh();
    void refreshRevenue();
  };

  const isAnyRefreshing = refreshing || revenueRefreshing;
  const isAnyLoading = loading || revenueLoading;

  return (
    <div className="space-y-5 pb-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Tổng Quan Hệ Thống</h2>
          <p className="text-sm text-gray-500 mt-0.5">Số liệu thống kê doanh thu, chuỗi nhà hàng, sơ đồ bàn và thực đơn</p>
        </div>
        <button
          onClick={handleRefreshAll}
          disabled={isAnyRefreshing || isAnyLoading}
          className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-2 shadow-xs transition-colors self-start sm:self-auto cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={15} className={isAnyRefreshing ? 'animate-spin text-primary' : 'text-gray-500'} />
          <span>{isAnyRefreshing ? 'Đang cập nhật...' : 'Làm mới'}</span>
        </button>
      </div>

      {/* 5 KPI Metric Cards */}
      <DashboardStatCards
        loading={loading}
        branches={branches}
        activeBranchesCount={activeBranchesCount}
        tables={tables}
        tableTypes={tableTypes}
        categories={categories}
        menuItems={menuItems}
        activeMenuItemsCount={activeMenuItemsCount}
      />

      {/* Revenue Statistics Overview */}
      <RevenueOverviewSection
        branches={branches}
        preset={preset}
        fromDate={fromDate}
        toDate={toDate}
        branchId={branchId}
        groupBy={groupBy}
        stats={revenueStats}
        loading={revenueLoading}
        onApplyPreset={applyPreset}
        onCustomRangeChange={updateCustomRange}
        onBranchChange={setBranchId}
        onGroupByChange={setGroupBy}
      />

      {/* Grid: Branch Overview & Featured Items */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <BranchTableSummary loading={loading} tablesPerBranch={tablesPerBranch} />
        <FeaturedItemsList loading={loading} featuredMenuItems={featuredMenuItems} />
      </div>
    </div>
  );
};

export default Dashboard;
