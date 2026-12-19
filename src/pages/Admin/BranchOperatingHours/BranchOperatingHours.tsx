import React, { useState, useEffect, useCallback } from 'react';
import { AlertCircle, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../features/auth/AuthContext';
import { branchService } from '../../../services/admin/branchService';
import { IBranch } from '../../../types/admin/branch.type';
import Select from '../../../components/ui/Select';
import BranchCapacitySection from './BranchCapacitySection';
import OperatingHoursScheduleSection from './OperatingHoursScheduleSection';
import { useOperatingHoursState } from './useOperatingHoursState';

interface BranchOperatingHoursProps {
  mode?: 'admin' | 'staff';
}

const BranchOperatingHours: React.FC<BranchOperatingHoursProps> = ({ mode = 'admin' }) => {
  const { user } = useAuth();
  const isStaffView = mode === 'staff' || user?.role === 'STAFF';
  const staffBranchId = user?.branchId ? user.branchId : (user?.branch?.id ?? '');

  const [branches, setBranches] = useState<IBranch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>(isStaffView ? staffBranchId : '');

  const activeBranchId = isStaffView ? staffBranchId : selectedBranchId;

  const {
    loading,
    openingTime,
    closingTime,
    slotDurationMinutes,
    dailyHours,
    capacity,
    setOpeningTime,
    setClosingTime,
    setSlotDurationMinutes,
    fetchBranchData,
    persistHours,
    handleToggleDay,
    handleChangeDayTime,
    handleDailyTimeBlur,
    handleApplyToAllDays,
  } = useOperatingHoursState({ branchId: activeBranchId, autoSaveOnEdit: true });

  const fetchInitialBranches = useCallback(async () => {
    if (isStaffView) return;
    try {
      const res = await branchService.getBranches({ limit: 100 });
      let branchList: IBranch[] = [];
      if (Array.isArray(res)) {
        branchList = res;
      } else if (Array.isArray(res?.data)) {
        branchList = res.data;
      }
      setBranches(branchList);
      if (branchList.length > 0) {
        setSelectedBranchId((prev) => (prev ? prev : branchList[0].id));
      }
    } catch {
      toast.error('Lỗi khi tải danh sách chi nhánh');
    }
  }, [isStaffView]);

  useEffect(() => {
    fetchInitialBranches();
  }, [fetchInitialBranches]);

  useEffect(() => {
    fetchBranchData();
  }, [fetchBranchData]);

  if (isStaffView && !activeBranchId) {
    return (
      <div className="bg-white min-h-full p-8 text-center flex flex-col items-center justify-center">
        <AlertCircle size={40} className="text-amber-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-gray-800">Không tìm thấy thông tin cơ sở</h3>
        <p className="text-sm text-gray-500 mt-1">
          Tài khoản của bạn chưa được liên kết với chi nhánh nào. Vui lòng liên hệ Quản trị viên.
        </p>
      </div>
    );
  }

  const selectedBranchName = isStaffView
    ? (user?.branch?.name ?? user?.branchName ?? 'Chi nhánh')
    : (branches.find((b) => b.id === activeBranchId)?.name ?? 'Chi nhánh');

  const containerClass = isStaffView
    ? 'bg-white min-h-full p-6 space-y-6'
    : 'bg-white rounded-lg shadow-sm border border-gray-100 p-6 space-y-6';

  return (
    <div className={containerClass}>
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">
            Giờ Hoạt Động &amp; Sức Chứa Chi Nhánh
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Thiết lập khung giờ đón khách, thời lượng slot dùng bữa và theo dõi sức chứa bàn ghế
          </p>
        </div>

        {!isStaffView && (
          <div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-300">
            <Building2 size={16} className="text-primary shrink-0" />
            <div className="flex flex-col">
              <span className="text-xs font-bold text-gray-400 uppercase">Cơ Sở Phục Vụ</span>
              <Select
                tone="light"
                variant="ghost"
                className="min-w-[220px] -ml-1"
                value={selectedBranchId}
                onChange={setSelectedBranchId}
                aria-label="Cơ sở phục vụ"
                options={branches.map((b) => ({ value: b.id, label: b.name }))}
              />
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-500 space-y-3">
          <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium">Đang tải dữ liệu giờ hoạt động &amp; sức chứa cơ sở...</p>
        </div>
      ) : (
        <div className="space-y-6">
          <BranchCapacitySection
            capacity={capacity}
            slotDurationMinutes={slotDurationMinutes}
            branchName={selectedBranchName}
          />

          <OperatingHoursScheduleSection
            openingTime={openingTime}
            closingTime={closingTime}
            slotDurationMinutes={slotDurationMinutes}
            dailyHours={dailyHours}
            onOpeningTimeChange={setOpeningTime}
            onClosingTimeChange={setClosingTime}
            onDefaultTimeBlur={(field, val) =>
              persistHours(
                { [field]: val },
                field === 'openingTime' ? 'Đã lưu giờ mở cửa mặc định' : 'Đã lưu giờ đóng cửa mặc định',
              )
            }
            onSlotDurationChange={(newDuration) => {
              setSlotDurationMinutes(newDuration);
              persistHours({ slotDurationMinutes: newDuration }, `Đã lưu thời lượng slot: ${newDuration} phút`);
            }}
            onApplyToAllDays={handleApplyToAllDays}
            onToggleDay={handleToggleDay}
            onChangeDayTime={handleChangeDayTime}
            onDayTimeBlur={handleDailyTimeBlur}
          />
        </div>
      )}
    </div>
  );
};

export default BranchOperatingHours;
