import React, { useState, useMemo } from 'react';
import { ITable } from '../../types/admin/table.type';
import { Users, Lock, CheckCircle2, AlertTriangle, Info, Coffee, QrCode, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  getEstimatedEndTime,
  getNonTodayReservationDateLabel,
} from '../../pages/Reservation/reservationUtils';

export interface TableMapProps {
  tables: ITable[];
  mode?: 'customer' | 'admin';
  selectedTableId?: string | null;
  selectedTableIds?: string[];
  onSelectTable?: (table: ITable) => void;
  onTableAction?: (table: ITable) => void;
  onViewQr?: (table: ITable) => void;
  partySize?: number;
  loading?: boolean;
}

interface TableCardFlags {
  capacity: number;
  isSelected: boolean;
  isLockedByOthers: boolean;
  isLockedByMe: boolean;
  isOccupied: boolean;
  isDirty: boolean;
  isMaintenance: boolean;
  isReserved: boolean;
  isAvailable: boolean;
  isUnderCapacity: boolean;
  canClickCustomer: boolean;
}

interface TableCardAppearance {
  cardStyle: string;
  badgeBg: string;
  statusText: string;
}

function computeTableFlags(
  table: ITable,
  mode: 'customer' | 'admin',
  selectedTableId: string | null,
  selectedTableIds: string[],
  partySize: number,
): TableCardFlags {
  const capacity = table.tableType?.capacity || 2;
  const isSelected = selectedTableId === table.id || selectedTableIds.includes(table.id);
  const isLockedByOthers = Boolean(table.lockStatus?.isLocked && !table.lockStatus?.lockedByMe);
  const isLockedByMe = Boolean(table.lockStatus?.isLocked && table.lockStatus?.lockedByMe);
  const isCustomerMode = mode === 'customer';
  const isOccupied = isCustomerMode ? Boolean(table.isOccupiedNow) : table.status === 'OCCUPIED';
  const isDirty = table.status === 'DIRTY';
  const isMaintenance = table.status === 'MAINTENANCE';
  const isReserved = isCustomerMode
    ? !isOccupied && Boolean(table.isReserved)
    : !isOccupied && !isDirty && !isMaintenance && Boolean(table.isReserved || table.nextReservation);
  const isAvailable = isCustomerMode
    ? !isOccupied && !isReserved && !isMaintenance && !isDirty && !isLockedByOthers && !isLockedByMe
    : table.status === 'AVAILABLE' && !isReserved && !isLockedByOthers && !isLockedByMe;

  return {
    capacity,
    isSelected,
    isLockedByOthers,
    isLockedByMe,
    isOccupied,
    isDirty,
    isMaintenance,
    isReserved,
    isAvailable,
    isUnderCapacity: isCustomerMode && partySize > capacity,
    canClickCustomer: (isAvailable || isLockedByMe) && !isDirty,
  };
}

function getTableAppearance(flags: TableCardFlags, isCustomerMode: boolean): TableCardAppearance {
  if (flags.isSelected || flags.isLockedByMe) {
    return {
      cardStyle: 'bg-primary/10 border-primary ring-2 ring-primary text-primary shadow-lg shadow-primary/15',
      badgeBg: 'bg-primary text-white',
      statusText: 'Bạn đang giữ bàn',
    };
  }
  if (flags.isLockedByOthers) {
    return {
      cardStyle: 'bg-amber-500/10 border-amber-400 text-amber-700 dark:text-amber-300 ring-1 ring-amber-400/50',
      badgeBg: 'bg-amber-500 text-white animate-pulse',
      statusText: 'Đã có khách giữ chỗ',
    };
  }
  if (flags.isOccupied) {
    return {
      cardStyle: 'bg-rose-500/10 border-rose-400 text-rose-700 dark:text-rose-400',
      badgeBg: 'bg-red-600 text-white',
      statusText: isCustomerMode ? 'Đang phục vụ' : 'Có khách',
    };
  }
  if (flags.isReserved) {
    return {
      cardStyle: 'bg-rose-500/10 border-rose-300 text-rose-700 dark:text-rose-400 opacity-90',
      badgeBg: 'bg-rose-500 text-white',
      statusText: isCustomerMode ? 'Đã được đặt' : 'Đã đặt',
    };
  }
  if (flags.isDirty) {
    return {
      cardStyle: isCustomerMode
        ? 'bg-amber-500/5 dark:bg-amber-950/20 border-dashed border-amber-300 dark:border-amber-700/60 text-amber-700 dark:text-amber-400 opacity-60 cursor-not-allowed select-none'
        : 'bg-yellow-500/10 border-yellow-300 text-yellow-700 dark:text-yellow-400 opacity-80',
      badgeBg: 'bg-yellow-500 text-white',
      statusText: isCustomerMode ? 'Đang dọn dẹp' : 'Cần dọn',
    };
  }
  if (flags.isMaintenance) {
    return {
      cardStyle: 'bg-gray-100 dark:bg-dark-surface border-gray-300 text-gray-400 opacity-50',
      badgeBg: 'bg-gray-400 text-white',
      statusText: 'Bảo trì',
    };
  }
  if (flags.isAvailable) {
    return {
      cardStyle:
        'bg-emerald-500/10 border-emerald-400/60 hover:border-emerald-500 hover:shadow-md hover:scale-[1.02] text-emerald-800 dark:text-emerald-300 cursor-pointer',
      badgeBg: 'bg-emerald-500 text-white',
      statusText: 'Sẵn sàng',
    };
  }
  return {
    cardStyle: 'bg-white dark:bg-dark-card border-gray-200 dark:border-dark-border text-gray-700',
    badgeBg: 'bg-gray-100 text-gray-700 dark:bg-dark-border dark:text-gray-300',
    statusText: 'Trống',
  };
}

interface TableReservationCardProps {
  table: ITable;
}

const TableReservationCard: React.FC<TableReservationCardProps> = ({ table }) => {
  const primaryReservation = table.currentReservation || table.nextReservation || null;
  if (!primaryReservation) return null;

  const primaryEndTime = getEstimatedEndTime(
    primaryReservation.reservationTime,
    primaryReservation.slotDurationMinutes,
    primaryReservation.estimatedEndTime,
  );
  const primaryDateBadge = getNonTodayReservationDateLabel(primaryReservation.reservationDate);
  const upcomingSecondary =
    table.currentReservation && table.nextReservation ? table.nextReservation : null;
  const upcomingSecondaryEndTime = upcomingSecondary
    ? getEstimatedEndTime(
        upcomingSecondary.reservationTime,
        upcomingSecondary.slotDurationMinutes,
        upcomingSecondary.estimatedEndTime,
      )
    : null;
  const dateSegment = primaryDateBadge ? ` • Ngày ${primaryDateBadge}` : '';
  const reservationTitle = `Khách: ${primaryReservation.customerName} (${primaryReservation.guestCount} khách)${dateSegment} • Giờ đặt ${primaryReservation.reservationTime} – Dự kiến kết thúc ${primaryEndTime}`;

  return (
    <div
      title={reservationTitle}
      className="mt-2.5 w-full rounded-xl bg-white/85 dark:bg-slate-900/55 border border-current/15 px-2.5 py-1.5 text-[11px] space-y-1 text-left shadow-2xs"
    >
      {primaryDateBadge && (
        <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
          <span>Ngày đặt</span>
          <span className="font-mono">{primaryDateBadge}</span>
        </div>
      )}
      <div className="flex items-center justify-between gap-1">
        <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 whitespace-nowrap">
          <Clock size={11} className="shrink-0 opacity-80" />
          <span>Giờ đặt</span>
        </span>
        <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
          {primaryReservation.reservationTime}
        </span>
      </div>
      <div className="flex items-center justify-between gap-1">
        <span className="text-slate-500 dark:text-slate-400 pl-3.5 whitespace-nowrap">
          Dự kiến xong
        </span>
        <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
          {primaryEndTime}
        </span>
      </div>
      {upcomingSecondary && (
        <div className="pt-1 border-t border-current/10 flex items-center justify-between gap-1 text-[10px]">
          <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Lượt kế
          </span>
          <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">
            {upcomingSecondary.reservationTime}–{upcomingSecondaryEndTime}
          </span>
        </div>
      )}
    </div>
  );
};

interface TableCardProps {
  table: ITable;
  mode: 'customer' | 'admin';
  selectedTableId: string | null;
  selectedTableIds: string[];
  partySize: number;
  onSelectTable?: (table: ITable) => void;
  onTableAction?: (table: ITable) => void;
  onViewQr?: (table: ITable) => void;
}

const TableCard: React.FC<TableCardProps> = ({
  table,
  mode,
  selectedTableId,
  selectedTableIds,
  partySize,
  onSelectTable,
  onTableAction,
  onViewQr,
}) => {
  const isCustomerMode = mode === 'customer';
  const flags = computeTableFlags(table, mode, selectedTableId, selectedTableIds, partySize);
  const { cardStyle, badgeBg, statusText } = getTableAppearance(flags, isCustomerMode);

  const handleCardClick = () => {
    if (isCustomerMode) {
      if (flags.canClickCustomer && onSelectTable) {
        onSelectTable(table);
      }
      return;
    }
    onTableAction?.(table);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.2 }}
      onClick={handleCardClick}
      className={`relative rounded-2xl p-4 border transition-all duration-200 flex flex-col justify-between ${mode === 'admin' ? 'min-h-[185px]' : 'min-h-[145px]'} ${cardStyle}`}
    >
      {/* Nút xem nhanh QR bàn cho Admin */}
      {mode === 'admin' && onViewQr && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onViewQr(table);
          }}
          title="Xem mã QR gọi món của bàn"
          className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-white/90 dark:bg-slate-800/90 hover:bg-primary hover:text-white text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-xs transition-colors cursor-pointer z-10"
        >
          <QrCode size={14} />
        </button>
      )}

      {/* Ghế minh họa phía trên bàn (chỉ ở mode khách hàng) */}
      {isCustomerMode && (
        <div className="flex justify-center gap-1.5 mb-2 opacity-60">
          {Array.from({ length: Math.min(flags.capacity, 4) }).map((_, idx) => (
            <span key={idx} className="w-2.5 h-1.5 rounded-t-sm bg-current" />
          ))}
        </div>
      )}

      {/* Nội dung trung tâm */}
      <div className="text-center my-auto flex flex-col items-center justify-center w-full">
        <div className="flex items-center justify-center gap-1">
          <h4 className="text-lg font-black tracking-tight font-mono">{table.tableNumber}</h4>
          {table.tableType?.name?.toLowerCase().includes('vip') && (
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-400 text-amber-950 uppercase">
              VIP
            </span>
          )}
        </div>
        <p className="text-xs font-medium opacity-75 mt-0.5 flex items-center justify-center gap-1">
          <Users size={12} />
          <span>{flags.capacity} chỗ</span>
        </p>

        {/* Chi nhánh & Tầng cho admin */}
        {mode === 'admin' && (
          <div className="mt-2.5 pt-2 border-t border-current/15 flex flex-col items-center gap-1 w-full text-center">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Tầng {table.floor}
            </span>
            {table.branch?.name && (
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 leading-snug px-1 break-words">
                <span className="text-slate-400 dark:text-slate-500 font-normal">Chi nhánh: </span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {table.branch.name}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Giờ đặt & giờ dự kiến kết thúc cho Admin */}
        {mode === 'admin' && <TableReservationCard table={table} />}
      </div>

      {/* Ghế minh họa phía dưới bàn (chỉ ở mode khách hàng) */}
      {isCustomerMode && (
        <div className="flex justify-center gap-1.5 mt-2 mb-2 opacity-60">
          {Array.from({ length: Math.min(flags.capacity, 4) }).map((_, idx) => (
            <span key={idx} className="w-2.5 h-1.5 rounded-b-sm bg-current" />
          ))}
        </div>
      )}

      {/* Badge trạng thái */}
      <div className="mt-2.5 pt-2 border-t border-current/15 flex items-center justify-between">
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeBg}`}>
          {statusText}
        </span>

        {flags.isLockedByMe && (
          <span className="text-[10px] font-bold text-primary flex items-center gap-0.5">
            <CheckCircle2 size={12} />
            Đã chọn
          </span>
        )}

        {flags.isLockedByOthers && (
          <Lock size={12} className="text-amber-500 shrink-0" />
        )}
      </div>

      {/* Cảnh báo nếu số khách đông hơn sức chứa bàn */}
      {flags.isUnderCapacity && flags.isAvailable && (
        <div className="absolute top-2 right-2" title={`Bàn ${flags.capacity} chỗ (có thể chọn ghép nhiều bàn cho ${partySize} khách)`}>
          <AlertTriangle size={14} className="text-amber-500" />
        </div>
      )}
    </motion.div>
  );
};

export const TableMap: React.FC<TableMapProps> = ({
  tables,
  mode = 'customer',
  selectedTableId = null,
  selectedTableIds = [],
  onSelectTable,
  onTableAction,
  onViewQr,
  partySize = 1,
  loading = false,
}) => {
  // 1. Phân nhóm bàn theo từng tầng
  const floorMap = useMemo(() => {
    const map = new Map<number, ITable[]>();
    tables.forEach((t) => {
      const floor = t.floor || 1;
      if (!map.has(floor)) {
        map.set(floor, []);
      }
      map.get(floor)!.push(t);
    });

    // Sắp xếp số tầng tăng dần
    const sortedFloors = Array.from(map.keys()).sort((a, b) => a - b);
    return { map, floors: sortedFloors };
  }, [tables]);

  const [activeFloor, setActiveFloor] = useState<number>(() => {
    return floorMap.floors[0] || 1;
  });

  // Đồng bộ activeFloor nếu danh sách tầng thay đổi
  React.useEffect(() => {
    if (activeFloor === -1) return; // Giữ nguyên khi chọn "Tất cả tầng"
    if (floorMap.floors.length > 0 && !floorMap.floors.includes(activeFloor)) {
      setActiveFloor(floorMap.floors[0]);
    }
  }, [floorMap.floors, activeFloor]);

  const currentFloorTables = useMemo(() => {
    const list = activeFloor === -1 ? [...tables] : (floorMap.map.get(activeFloor) || []);
    return list.sort((a, b) => {
      const branchA = a.branch?.name || '';
      const branchB = b.branch?.name || '';
      if (branchA !== branchB) return branchA.localeCompare(branchB, undefined, { numeric: true });
      if (a.floor !== b.floor) return a.floor - b.floor;
      return a.tableNumber.localeCompare(b.tableNumber, undefined, { numeric: true });
    });
  }, [tables, floorMap.map, activeFloor]);

  // Thống kê nhanh tình trạng bàn của chi nhánh
  const stats = useMemo(() => {
    let available = 0;
    let locked = 0;
    let occupied = 0;
    let dirty = 0;
    let maintenance = 0;
    let reserved = 0;

    tables.forEach((t) => {
      const isOccupiedTable =
        mode === 'customer' ? Boolean(t.isOccupiedNow) : t.status === 'OCCUPIED';
      const isReservedTable = mode === 'customer' ? Boolean(t.isReserved) : Boolean(t.isReserved || t.nextReservation);
      if (t.lockStatus?.isLocked) {
        locked++;
      } else if (isOccupiedTable) {
        occupied++;
      } else if (mode !== 'customer' && t.status === 'DIRTY') {
        dirty++;
      } else if (t.status === 'MAINTENANCE') {
        maintenance++;
      } else if (isReservedTable) {
        reserved++;
      } else {
        available++;
      }
    });

    return { total: tables.length, available, locked, occupied, dirty, maintenance, reserved };
  }, [tables, mode]);

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-gray-500 dark:text-gray-400">Đang tải sơ đồ bàn...</p>
      </div>
    );
  }

  if (tables.length === 0) {
    return (
      <div className="p-8 text-center bg-gray-50 dark:bg-dark-card rounded-2xl border border-dashed border-gray-300 dark:border-dark-border">
        <Coffee className="w-12 h-12 text-gray-400 mx-auto mb-3 opacity-60" />
        <p className="text-base font-semibold text-gray-700 dark:text-gray-200">
          {mode === 'admin' ? 'Chưa có bàn nào phù hợp' : 'Chưa có bàn nào tại chi nhánh này'}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          {mode === 'admin'
            ? 'Vui lòng kiểm tra lại bộ lọc hoặc tạo thêm bàn.'
            : 'Vui lòng chọn chi nhánh khác hoặc liên hệ bộ phận hỗ trợ.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-gray-50 dark:bg-dark-surface/60 rounded-xl border border-gray-200 dark:border-dark-border text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded-md bg-emerald-500 shadow-sm" />
            <span className="text-gray-700 dark:text-gray-300">Bàn trống ({stats.available})</span>
          </div>
          <div className="flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded-md bg-amber-500 animate-pulse shadow-sm" />
            <span className="text-gray-700 dark:text-gray-300">Đang giữ chỗ ({stats.locked})</span>
          </div>
          <div className="flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded-md bg-rose-500 shadow-sm" />
            <span className="text-gray-700 dark:text-gray-300">Đã được đặt ({stats.reserved})</span>
          </div>
          {stats.dirty > 0 && (
            <div className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-md bg-yellow-500 shadow-sm" />
              <span className="text-gray-700 dark:text-gray-300">
                {mode === 'customer' ? 'Đang dọn dẹp' : 'Chờ dọn'} ({stats.dirty})
              </span>
            </div>
          )}
          {(mode === 'admin' || stats.occupied > 0) && (
            <div className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-md bg-red-600 shadow-sm" />
              <span className="text-gray-700 dark:text-gray-300">
                {mode === 'customer' ? 'Đang phục vụ' : 'Có khách'} ({stats.occupied})
              </span>
            </div>
          )}
        </div>

        {mode === 'customer' && (
          <div className="text-text-secondary dark:text-gray-400 font-medium flex items-center gap-1.5">
            <Info size={14} className="text-primary" />
            <span>Click vào các bàn màu xanh để chọn (có thể ghép tối đa 5 bàn, giữ trong 10 phút)</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 border-b border-gray-200 dark:border-dark-border pb-2 overflow-x-auto">
        {mode === 'admin' && floorMap.floors.length > 1 && (
          <button
            type="button"
            onClick={() => setActiveFloor(-1)}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 whitespace-nowrap ${activeFloor === -1
                ? 'bg-primary text-white shadow-md shadow-primary/25 scale-[1.02]'
                : 'bg-white dark:bg-dark-card text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-dark-border'
              }`}
          >
            <span>Tất cả tầng</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${activeFloor === -1 ? 'bg-white/20 text-white' : 'bg-gray-200 dark:bg-dark-border text-gray-600 dark:text-gray-400'
                }`}
            >
              {tables.length} bàn
            </span>
          </button>
        )}
        {floorMap.floors.map((floor) => {
          const count = floorMap.map.get(floor)?.length || 0;
          const isActive = floor === activeFloor;
          return (
            <button
              key={floor}
              onClick={() => setActiveFloor(floor)}
              className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 whitespace-nowrap ${isActive
                  ? 'bg-primary text-white shadow-md shadow-primary/25 scale-[1.02]'
                  : 'bg-white dark:bg-dark-card text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-dark-border'
                }`}
            >
              <span>Tầng {floor}</span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-gray-200 dark:bg-dark-border text-gray-600 dark:text-gray-400'
                  }`}
              >
                {count} bàn
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        <AnimatePresence mode="popLayout">
          {currentFloorTables.map((table) => (
            <TableCard
              key={table.id}
              table={table}
              mode={mode}
              selectedTableId={selectedTableId}
              selectedTableIds={selectedTableIds}
              partySize={partySize}
              onSelectTable={onSelectTable}
              onTableAction={onTableAction}
              onViewQr={onViewQr}
            />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default TableMap;
