import React, { useEffect } from 'react';
import { Save, Building2 } from 'lucide-react';
import { IBranch } from '../../../types/admin/branch.type';
import Modal from '../../../components/ui/Modal';
import BranchCapacitySection from '../BranchOperatingHours/BranchCapacitySection';
import OperatingHoursScheduleSection from '../BranchOperatingHours/OperatingHoursScheduleSection';
import { useOperatingHoursState } from '../BranchOperatingHours/useOperatingHoursState';

interface BranchOperatingHoursModalProps {
  isOpen: boolean;
  onClose: () => void;
  branch: IBranch | null;
  onSuccess?: () => void;
}

export const BranchOperatingHoursModal: React.FC<BranchOperatingHoursModalProps> = ({
  isOpen,
  onClose,
  branch,
  onSuccess,
}) => {
  const {
    loading,
    saving,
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
    handleApplyToAllDays,
  } = useOperatingHoursState({
    branchId: branch ? branch.id : '',
    autoSaveOnEdit: false,
  });

  useEffect(() => {
    if (isOpen && branch) {
      fetchBranchData();
    }
  }, [isOpen, branch, fetchBranchData]);

  const handleSave = async () => {
    const saved = await persistHours({}, 'Đã lưu cấu hình giờ hoạt động & suất dùng bữa thành công!');
    if (saved) {
      if (onSuccess) onSuccess();
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Cấu Hình Giờ Hoạt Động & Sức Chứa Chi Nhánh"
      maxWidth="max-w-4xl"
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <Building2 size={20} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-base">{branch?.name}</h3>
              <p className="text-xs text-gray-500">
                {branch?.streetAddress}
                {branch?.ward?.name ? `, ${branch.ward.name}` : ''}
                {branch?.province?.name ? `, ${branch.province.name}` : ''}
              </p>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
              branch?.status === 'ACTIVE'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            {branch?.status === 'ACTIVE' ? 'Đang hoạt động' : 'Tạm đóng'}
          </span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-500 space-y-2">
            <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-sm">Đang tải cấu hình giờ hoạt động &amp; sức chứa...</p>
          </div>
        ) : (
          <>
            <BranchCapacitySection
              capacity={capacity}
              slotDurationMinutes={slotDurationMinutes}
            />

            <OperatingHoursScheduleSection
              openingTime={openingTime}
              closingTime={closingTime}
              slotDurationMinutes={slotDurationMinutes}
              dailyHours={dailyHours}
              onOpeningTimeChange={setOpeningTime}
              onClosingTimeChange={setClosingTime}
              onSlotDurationChange={setSlotDurationMinutes}
              onApplyToAllDays={handleApplyToAllDays}
              onToggleDay={handleToggleDay}
              onChangeDayTime={handleChangeDayTime}
            />

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50 cursor-pointer"
              >
                Hủy
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-primary hover:bg-primary-dark rounded-xl shadow-xs transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer"
              >
                {saving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    <span>Lưu Cấu Hình</span>
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};

export default BranchOperatingHoursModal;
