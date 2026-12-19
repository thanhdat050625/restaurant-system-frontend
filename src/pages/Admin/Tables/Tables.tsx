import React, { useState, useEffect, useCallback, useRef } from 'react';
import { tableService } from '../../../services/admin/tableService';
import { branchService } from '../../../services/admin/branchService';
import { tableTypeService } from '../../../services/admin/tableTypeService';
import { ITable } from '../../../types/admin/table.type';
import { IBranch } from '../../../types/admin/branch.type';
import { ITableType } from '../../../types/admin/table-type.type';
import { PaginationMeta } from '../../../types/api-response.type';
import Modal from '../../../components/ui/Modal';
import ConfirmModal from '../../../components/ui/ConfirmModal';
import TableForm, { TableFormData } from './TableForm';
import BulkTableForm, { BulkTableFormData } from './BulkTableForm';
import Pagination from '../../../components/common/Pagination';
import { Search, Filter, Plus, Layers, LayoutGrid, List, Building2, QrCode, Clock } from 'lucide-react';
import TableMap from '../../../components/table/TableMap';
import TableQRModal from '../../../components/table/TableQRModal';
import { getEstimatedEndTime } from '../../Reservation/reservationUtils';
import { socketService } from '../../../services/socketService';
import toast from 'react-hot-toast';
import Select from '../../../components/ui/Select';

const TABLE_STATUS_BADGE: Record<string, { className: string; label: string }> = {
  AVAILABLE: { className: 'bg-green-100 text-green-800', label: 'Trống' },
  OCCUPIED: { className: 'bg-red-100 text-red-800', label: 'Có khách' },
  DIRTY: { className: 'bg-yellow-100 text-yellow-800', label: 'Cần dọn' },
  MAINTENANCE: { className: 'bg-gray-100 text-gray-800', label: 'Bảo trì' },
};

const DEFAULT_TABLE_STATUS_BADGE = { className: 'bg-gray-100 text-gray-800', label: 'Bảo trì' };

const getTableStatusBadge = (status: string) => {
  const badge = TABLE_STATUS_BADGE[status];
  if (badge) return badge;
  return DEFAULT_TABLE_STATUS_BADGE;
};

const Tables: React.FC = () => {
  const [tables, setTables] = useState<ITable[]>([]);
  const [branches, setBranches] = useState<IBranch[]>([]);
  const [tableTypes, setTableTypes] = useState<ITableType[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'LIST' | 'MAP'>('MAP');

  // Pagination & Filter state
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [search, setSearch] = useState<string>('');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('ALL');
  const selectedBranch = branches.find((b) => b.id === selectedBranchId);
  const [selectedTableTypeId, setSelectedTableTypeId] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Form modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [selectedTable, setSelectedTable] = useState<ITable | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Confirm delete state
  const [deleteTable, setDeleteTable] = useState<ITable | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // QR Modal state
  const [qrTable, setQrTable] = useState<ITable | null>(null);

  const fetchInitialData = useCallback(async () => {
    try {
      const [branchesRes, typesRes] = await Promise.all([
        branchService.getBranches({ limit: 100 }),
        tableTypeService.getTableTypes({ limit: 100 })
      ]);

      if (branchesRes?.data) setBranches(branchesRes.data);
      if (typesRes?.data) setTableTypes(typesRes.data);

    } catch (error) {
      console.error('Error fetching initial data:', error);
      toast.error('Lỗi khi tải dữ liệu cấu hình');
    }
  }, []);

  const fetchTablesOnly = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true);
      const queryLimit = viewMode === 'MAP' ? 500 : limit;
      const params: any = { page: viewMode === 'MAP' ? 1 : page, limit: queryLimit };

      if (search.trim()) {
        params.search = search.trim();
      }

      if (selectedBranchId !== 'ALL') {
        params.branchId = selectedBranchId;
      }

      if (selectedTableTypeId !== 'ALL') {
        params.tableTypeId = selectedTableTypeId;
      }

      if (statusFilter !== 'ALL') {
        params.status = statusFilter;
      }

      const res = await tableService.getTables(params);
      if (Array.isArray(res)) {
        setTables(res);
        setMeta(null);
      } else {
        setTables(res?.data ? res.data : []);
        setMeta(res?.meta ? res.meta : null);
      }
    } catch (error) {
      console.error('Error fetching tables:', error);
      toast.error('Lỗi khi tải danh sách bàn');
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [viewMode, limit, page, search, selectedBranchId, selectedTableTypeId, statusFilter]);

  const fetchTablesOnlyRef = useRef(fetchTablesOnly);
  useEffect(() => {
    fetchTablesOnlyRef.current = fetchTablesOnly;
  }, [fetchTablesOnly]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  useEffect(() => {
    fetchTablesOnly();
  }, [fetchTablesOnly]);

  // Lắng nghe sự kiện WebSocket realtime khi chọn một chi nhánh cụ thể
  useEffect(() => {
    socketService.connect();

    const branchIdsToJoin: string[] = [];
    if (selectedBranchId === 'ALL') {
      branches.forEach((b) => branchIdsToJoin.push(b.id));
    } else if (selectedBranchId) {
      branchIdsToJoin.push(selectedBranchId);
    }

    branchIdsToJoin.forEach((bId) => socketService.joinBranch(bId));

    const handleTableLocked = (lockInfo: any) => {
      setTables((prev) =>
        prev.map((t) =>
          t.id === lockInfo.tableId
            ? {
                ...t,
                lockStatus: {
                  isLocked: true,
                  lockedByMe: false,
                  expiresIn: lockInfo.expiresIn || 600,
                },
              }
            : t
        )
      );
    };

    const handleTableReleased = ({ tableId }: { tableId: string }) => {
      setTables((prev) =>
        prev.map((t) =>
          t.id === tableId
            ? {
                ...t,
                lockStatus: {
                  isLocked: false,
                  lockedByMe: false,
                  expiresIn: null,
                },
              }
            : t
        )
      );
    };

    const handleTableReserved = ({ tableId }: { tableId: string }) => {
      setTables((prev) =>
        prev.map((t) =>
          t.id === tableId
            ? {
                ...t,
                isReserved: true,
                lockStatus: {
                  isLocked: false,
                  lockedByMe: false,
                  expiresIn: null,
                },
              }
            : t
        )
      );
      fetchTablesOnlyRef.current(false);
    };

    const handleTableStatusChanged = (tableData: any) => {
      setTables((prev) =>
        prev.map((t) =>
          t.id === tableData.id
            ? {
                ...t,
                status: tableData.status,
                dirtySince: tableData.dirtySince !== undefined ? tableData.dirtySince : t.dirtySince,
                note: tableData.note !== undefined ? tableData.note : t.note,
              }
            : t
        )
      );
      fetchTablesOnlyRef.current(false);
    };

    const handleReservationChanged = () => {
      fetchTablesOnlyRef.current(false);
    };

    socketService.on('table:locked', handleTableLocked);
    socketService.on('table:released', handleTableReleased);
    socketService.on('table:reserved', handleTableReserved);
    socketService.on('table:status_changed', handleTableStatusChanged);
    socketService.on('reservation:created', handleReservationChanged);
    socketService.on('reservation:updated', handleReservationChanged);

    return () => {
      socketService.off('table:locked', handleTableLocked);
      socketService.off('table:released', handleTableReleased);
      socketService.off('table:reserved', handleTableReserved);
      socketService.off('table:status_changed', handleTableStatusChanged);
      socketService.off('reservation:created', handleReservationChanged);
      socketService.off('reservation:updated', handleReservationChanged);
      branchIdsToJoin.forEach((bId) => socketService.leaveBranch(bId));
    };
  }, [selectedBranchId, branches]);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleBranchFilterChange = (value: string) => {
    setSelectedBranchId(value);
    setPage(1);
  };

  const handleTableTypeFilterChange = (value: string) => {
    setSelectedTableTypeId(value);
    setPage(1);
  };

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleOpenModal = (table?: ITable) => {
    setSelectedTable(table ? table : null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setSelectedTable(null);
    setIsModalOpen(false);
  };

  const handleOpenBulkModal = () => {
    setIsBulkModalOpen(true);
  };

  const handleCloseBulkModal = () => {
    setIsBulkModalOpen(false);
  };

  const handleSubmit = async (data: TableFormData) => {
    try {
      setIsSubmitting(true);
      if (selectedTable) {
        const res = await tableService.updateTable(selectedTable.id, data);
        const resData = (res as any)?.data;
        const updated = resData !== undefined ? resData : res;
        const branchIdToCheck = updated.branchId ? updated.branchId : selectedTable.branchId;
        const tableTypeIdToCheck = updated.tableTypeId ? updated.tableTypeId : selectedTable.tableTypeId;
        const matchedBranch = branches.find(b => b.id === branchIdToCheck);
        const matchedType = tableTypes.find(tt => tt.id === tableTypeIdToCheck);
        setTables(prev => prev.map(t => t.id === selectedTable.id ? { 
          ...t, 
          ...updated, 
          branch: matchedBranch ? matchedBranch : t.branch, 
          tableType: matchedType ? matchedType : t.tableType 
        } : t));
        toast.success('Cập nhật bàn thành công!');
        handleCloseModal();
      } else {
        await tableService.createTable(data);
        toast.success('Thêm bàn thành công!');
        handleCloseModal();
        fetchTablesOnly(false);
      }
    } catch (error: any) {
      const errRes = error?.response?.data?.message || error?.message;
      toast.error(errRes ? errRes : 'Có lỗi xảy ra!');
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBulkSubmit = async (data: BulkTableFormData) => {
    try {
      setIsSubmitting(true);
      const res = await tableService.bulkCreateTables(data);
      const succMsg = (res as any)?.message || (res as any)?.data?.message;
      toast.success(succMsg ? succMsg : 'Tạo hàng loạt bàn thành công!');
      handleCloseBulkModal();
      fetchTablesOnly(false);
    } catch (error: any) {
      const errRes = error?.response?.data?.message || error?.message;
      toast.error(errRes ? errRes : 'Có lỗi xảy ra!');
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClick = (table: ITable) => {
    setDeleteTable(table);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTable) return;
    try {
      setIsDeleting(true);
      await tableService.deleteTable(deleteTable.id);
      setTables(prev => prev.filter(t => t.id !== deleteTable.id));
      toast.success(`Xóa bàn "${deleteTable.tableNumber}" thành công!`);
      setDeleteTable(null);
    } catch (error: any) {
      const errRes = error?.response?.data?.message || error?.message;
      toast.error(errRes ? errRes : 'Xóa bàn thất bại!');
    } finally {
      setIsDeleting(false);
    }
  };

  let tablesContent: React.ReactNode;
  if (loading) {
    tablesContent = (
      <div className="text-center py-10">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
      </div>
    );
  } else if (viewMode === 'MAP') {
    tablesContent = (
      <TableMap
        tables={tables}
        mode="admin"
        onTableAction={(table) => handleOpenModal(table)}
        onViewQr={(table) => setQrTable(table)}
        loading={loading}
      />
    );
  } else {
    tablesContent = (
      <>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 text-sm">
                <th className="p-3 font-medium">Bàn</th>
                <th className="p-3 font-medium">Tầng</th>
                <th className="p-3 font-medium">Chi nhánh</th>
                <th className="p-3 font-medium">Loại bàn</th>
                <th className="p-3 font-medium">Lịch đặt bàn</th>
                <th className="p-3 font-medium text-center">Trạng thái</th>
                <th className="p-3 font-medium text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {tables.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-gray-500">
                    Không tìm thấy bàn nào phù hợp
                  </td>
                </tr>
              ) : (
                tables.map((table) => {
                  const activeRes = table.currentReservation || table.nextReservation || null;
                  const activeEndTime = activeRes
                    ? getEstimatedEndTime(
                        activeRes.reservationTime,
                        activeRes.slotDurationMinutes,
                        activeRes.estimatedEndTime,
                      )
                    : null;
                  const statusBadge = getTableStatusBadge(table.status);

                  return (
                    <tr key={table.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                      <td className="p-3 text-sm font-medium text-gray-900">{table.tableNumber}</td>
                      <td className="p-3 text-sm text-gray-600">Tầng {table.floor}</td>
                      <td className="p-3 text-sm text-gray-600">{table.branch?.name ? table.branch.name : 'N/A'}</td>
                      <td className="p-3 text-sm text-gray-600">{table.tableType?.name ? table.tableType.name : 'N/A'}</td>
                      <td className="p-3 text-xs text-gray-600">
                        {activeRes ? (
                          <div className="inline-flex flex-col gap-0.5">
                            <span className="inline-flex items-center gap-1 font-mono font-bold text-gray-800">
                              <Clock size={12} className="text-primary shrink-0" />
                              {activeRes.reservationTime} – {activeEndTime}
                            </span>
                            <span className="text-[11px] text-gray-500">
                              {table.currentReservation ? 'Đang phục vụ' : 'Đặt trước'} · {activeRes.guestCount} khách
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="p-3 text-sm text-center">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusBadge.className}`}>
                          {statusBadge.label}
                        </span>
                      </td>
                      <td className="p-3 text-sm text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => setQrTable(table)}
                            className="text-primary hover:text-primary-dark font-medium text-xs px-2 py-1 bg-orange-50 rounded hover:bg-orange-100 transition-colors inline-flex items-center gap-1 cursor-pointer"
                            title="Xem & tạo mã QR gọi món tại bàn"
                          >
                            <QrCode size={13} />
                            <span>QR Bàn</span>
                          </button>
                          <button
                            onClick={() => handleOpenModal(table)}
                            className="text-info hover:text-blue-700 font-medium text-xs px-2 py-1 bg-blue-50 rounded hover:bg-blue-100 transition-colors"
                          >
                            Sửa
                          </button>
                          <button
                            onClick={() => handleDeleteClick(table)}
                            className="text-error hover:text-red-700 font-medium text-xs px-2 py-1 bg-red-50 rounded hover:bg-red-100 transition-colors"
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination UI */}
        <Pagination
          meta={meta}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
        />
      </>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-xl font-bold text-gray-800">Danh sách Bàn</h2>
            {selectedBranch && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20 flex items-center gap-1 shadow-2xs">
                <Building2 size={13} />
                <span>{selectedBranch.name}</span>
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500 mt-1">Quản lý sơ đồ bàn và trạng thái phục vụ</p>
        </div>
        <div className="flex gap-3 items-center self-start sm:self-auto flex-wrap">
          {/* View Mode Toggle */}
          <div className="flex bg-gray-100 p-1 rounded-lg border border-gray-200">
            <button
              type="button"
              onClick={() => {
                setViewMode('MAP');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'MAP'
                  ? 'bg-white shadow text-primary font-bold'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <LayoutGrid size={15} />
              <span>Sơ đồ bàn (Map)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('LIST');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'LIST'
                  ? 'bg-white shadow text-gray-800 font-bold'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <List size={15} />
              <span>Danh sách</span>
            </button>
          </div>
          <button
            onClick={() => handleOpenBulkModal()}
            className="bg-secondary text-white px-4 py-2.5 rounded-lg hover:bg-opacity-90 transition-colors text-sm font-medium flex items-center gap-2 shadow-sm"
          >
            <Layers size={18} />
            <span>Tạo nhiều bàn</span>
          </button>
          <button
            onClick={() => handleOpenModal()}
            className="bg-primary text-white px-4 py-2.5 rounded-lg hover:bg-primary-dark transition-colors text-sm font-medium flex items-center gap-2 shadow-sm"
          >
            <Plus size={18} />
            <span>Thêm bàn</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={handleSearchChange}
            placeholder="Tìm theo số bàn, ghi chú..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:ring-primary focus:border-primary outline-none shadow-2xs"
          />
        </div>

        {/* Dropdowns Group */}
        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
          {/* Lọc chi nhánh - độ rộng tối thiểu 300px trên desktop để đọc trọn vẹn tên chi nhánh */}
          <div className="flex items-center gap-1.5 w-full sm:w-auto min-w-[280px] lg:w-80">
            <Filter size={18} className="text-gray-400 shrink-0 hidden sm:block" />
            <div className="flex-1 min-w-0">
              <Select
                className="w-full"
                size="sm" tone="light"
                value={selectedBranchId}
                onChange={handleBranchFilterChange}
                aria-label="Lọc chi nhánh"
                placeholder="Chọn chi nhánh..."
                options={[
                  { value: 'ALL', label: 'Tất cả chi nhánh' },
                  ...branches.map((b) => ({ value: b.id, label: b.name })),
                ]}
              />
            </div>
          </div>

          {/* Lọc loại bàn */}
          <div className="w-full sm:w-48 lg:w-52 shrink-0">
            <Select
              className="w-full"
              size="sm" tone="light"
              value={selectedTableTypeId}
              onChange={handleTableTypeFilterChange}
              aria-label="Lọc loại bàn"
              placeholder="Loại bàn..."
              options={[
                { value: 'ALL', label: 'Tất cả loại bàn' },
                ...tableTypes.map((tt) => ({ value: tt.id, label: `${tt.name} (${tt.capacity} chỗ)` })),
              ]}
            />
          </div>

          {/* Lọc trạng thái */}
          <div className="w-full sm:w-40 lg:w-44 shrink-0">
            <Select
              className="w-full"
              size="sm" tone="light"
              value={statusFilter}
              onChange={handleStatusFilterChange}
              aria-label="Lọc trạng thái bàn"
              placeholder="Trạng thái..."
              options={[
                { value: 'ALL', label: 'Tất cả trạng thái' },
                { value: 'AVAILABLE', label: 'Trống' },
                { value: 'OCCUPIED', label: 'Có khách' },
                { value: 'DIRTY', label: 'Cần dọn' },
                { value: 'MAINTENANCE', label: 'Bảo trì' },
              ]}
            />
          </div>
        </div>
      </div>

      {tablesContent}

      {/* Form Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={selectedTable ? "Sửa thông tin bàn" : "Thêm bàn mới"}
        maxWidth="max-w-2xl"
      >
        <TableForm
          initialData={selectedTable}
          branches={branches}
          tableTypes={tableTypes}
          onSubmit={handleSubmit}
          onCancel={handleCloseModal}
          isLoading={isSubmitting}
          selectedBranchId={selectedBranchId !== 'ALL' ? selectedBranchId : ''}
        />
      </Modal>

      {/* Bulk Form Modal */}
      <Modal
        isOpen={isBulkModalOpen}
        onClose={handleCloseBulkModal}
        title="Tạo nhiều bàn cùng lúc"
        maxWidth="max-w-3xl"
      >
        <BulkTableForm
          branches={branches}
          tableTypes={tableTypes}
          onSubmit={handleBulkSubmit}
          onCancel={handleCloseBulkModal}
          isLoading={isSubmitting}
          selectedBranchId={selectedBranchId !== 'ALL' ? selectedBranchId : ''}
        />
      </Modal>

      {/* Table QR Modal */}
      <TableQRModal
        table={qrTable}
        isOpen={!!qrTable}
        onClose={() => setQrTable(null)}
      />

      {/* Custom Confirm Modal */}
      <ConfirmModal
        isOpen={!!deleteTable}
        onClose={() => setDeleteTable(null)}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa bàn"
        message={`Bạn có chắc chắn muốn xóa bàn "${deleteTable?.tableNumber}" (Tầng ${deleteTable?.floor})?\n\nHành động này sẽ xóa dữ liệu bàn khỏi chi nhánh.`}
        confirmText="Xóa bàn"
        cancelText="Hủy"
        type="danger"
        isLoading={isDeleting}
      />
    </div>
  );
};

export default Tables;
