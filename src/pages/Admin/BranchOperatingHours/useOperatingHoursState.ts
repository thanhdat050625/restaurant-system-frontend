import { useState, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { branchService } from '../../../services/admin/branchService';
import {
  IBranchCapacityStats,
  IBranchOperatingHours,
  IDailyOperatingHour,
  IUpdateBranchOperatingHours,
} from '../../../types/admin/branch-operating-hours.type';

const extractErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<{ message?: string }>(error) && error.response?.data?.message) {
    return error.response.data.message;
  }
  return fallback;
};

const unwrapData = <T,>(res: T | { data?: T }): T | undefined => {
  if (res && typeof res === 'object' && 'data' in res) {
    return (res as { data?: T }).data;
  }
  return res as T;
};

const validateOperatingHours = (
  opTime: string,
  clTime: string,
  dailyHours: IDailyOperatingHour[],
  validateDaily: boolean,
): string | null => {
  if (opTime && clTime && opTime >= clTime) {
    return `Giờ mở cửa (${opTime}) phải trước giờ đóng cửa (${clTime})`;
  }
  if (!validateDaily) return null;
  for (const day of dailyHours) {
    if (day.isOpen && day.openTime >= day.closeTime) {
      return `Ngày thứ ${day.dayOfWeek}: Giờ mở cửa phải trước giờ đóng cửa`;
    }
  }
  return null;
};

interface UseOperatingHoursStateOptions {
  branchId: string;
  autoSaveOnEdit?: boolean;
}

export function useOperatingHoursState({
  branchId,
  autoSaveOnEdit = true,
}: UseOperatingHoursStateOptions) {
  const [loading, setLoading] = useState<boolean>(autoSaveOnEdit);
  const [saving, setSaving] = useState<boolean>(false);
  const [openingTime, setOpeningTime] = useState<string>('08:00');
  const [closingTime, setClosingTime] = useState<string>('22:00');
  const [slotDurationMinutes, setSlotDurationMinutes] = useState<number>(90);
  const [dailyHours, setDailyHours] = useState<IDailyOperatingHour[]>([]);
  const [capacity, setCapacity] = useState<IBranchCapacityStats | null>(null);

  const fetchBranchData = useCallback(async () => {
    if (!branchId) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const [hoursRes, capRes] = await Promise.all([
        branchService.getOperatingHours(branchId),
        branchService.getCapacity(branchId),
      ]);

      const hoursData = unwrapData<IBranchOperatingHours>(hoursRes);
      const capData = unwrapData<IBranchCapacityStats>(capRes);

      if (hoursData) {
        if (hoursData.openingTime) setOpeningTime(hoursData.openingTime);
        if (hoursData.closingTime) setClosingTime(hoursData.closingTime);
        if (hoursData.slotDurationMinutes) setSlotDurationMinutes(hoursData.slotDurationMinutes);
        if (Array.isArray(hoursData.dailyHours)) setDailyHours(hoursData.dailyHours);
      }
      if (capData) setCapacity(capData);
    } catch (error: unknown) {
      toast.error(extractErrorMessage(error, 'Lỗi khi tải thông tin giờ hoạt động'));
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  const persistHours = useCallback(
    async (updates: Partial<IUpdateBranchOperatingHours>, successMessage?: string): Promise<boolean> => {
      if (!branchId) return false;

      const opTime = updates.openingTime !== undefined ? updates.openingTime : openingTime;
      const clTime = updates.closingTime !== undefined ? updates.closingTime : closingTime;
      const nextDaily = updates.dailyHours !== undefined ? updates.dailyHours : dailyHours;

      const validationError = validateOperatingHours(opTime, clTime, nextDaily, !autoSaveOnEdit);
      if (validationError) {
        toast.error(validationError);
        return false;
      }

      try {
        setSaving(true);
        await branchService.updateOperatingHours(branchId, {
          openingTime: opTime,
          closingTime: clTime,
          slotDurationMinutes:
            updates.slotDurationMinutes !== undefined
              ? updates.slotDurationMinutes
              : slotDurationMinutes,
          dailyHours: nextDaily,
        });
        if (successMessage) toast.success(successMessage);
        return true;
      } catch (error: unknown) {
        toast.error(
          extractErrorMessage(error, autoSaveOnEdit ? 'Lỗi khi tự động lưu' : 'Lỗi khi lưu cấu hình'),
        );
        return false;
      } finally {
        setSaving(false);
      }
    },
    [branchId, openingTime, closingTime, slotDurationMinutes, dailyHours, autoSaveOnEdit],
  );

  const handleToggleDay = async (dayOfWeek: number) => {
    const updated = dailyHours.map((d) =>
      d.dayOfWeek === dayOfWeek ? { ...d, isOpen: !d.isOpen } : d,
    );
    setDailyHours(updated);
    if (autoSaveOnEdit) {
      const dayItem = updated.find((d) => d.dayOfWeek === dayOfWeek);
      await persistHours(
        { dailyHours: updated },
        `Đã chuyển sang: ${dayItem?.isOpen ? 'Mở cửa' : 'Nghỉ đóng'}`,
      );
    }
  };

  const handleChangeDayTime = (
    dayOfWeek: number,
    field: 'openTime' | 'closeTime',
    value: string,
  ) => {
    setDailyHours((prev) =>
      prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, [field]: value } : d)),
    );
  };

  const handleDailyTimeBlur = async (
    dayOfWeek: number,
    field: 'openTime' | 'closeTime',
    value: string,
  ) => {
    if (!value) return;
    const day = dailyHours.find((d) => d.dayOfWeek === dayOfWeek);
    if (day && day.isOpen) {
      const open = field === 'openTime' ? value : day.openTime;
      const close = field === 'closeTime' ? value : day.closeTime;
      if (open && close && open >= close) {
        toast.error(`Giờ mở cửa (${open}) phải trước giờ đóng cửa (${close})`);
        return;
      }
    }
    const updated = dailyHours.map((d) =>
      d.dayOfWeek === dayOfWeek ? { ...d, [field]: value } : d,
    );
    await persistHours({ dailyHours: updated }, 'Đã lưu giờ hoạt động chi tiết');
  };

  const handleApplyToAllDays = async () => {
    const updated = dailyHours.map((d) => ({
      ...d,
      openTime: openingTime,
      closeTime: closingTime,
    }));
    setDailyHours(updated);
    if (autoSaveOnEdit) {
      await persistHours({ dailyHours: updated }, 'Đã áp dụng và lưu giờ cho cả tuần!');
    } else {
      toast.success('Đã áp dụng giờ mặc định cho tất cả các ngày trong tuần!');
    }
  };

  return {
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
    handleDailyTimeBlur,
    handleApplyToAllDays,
  };
}
