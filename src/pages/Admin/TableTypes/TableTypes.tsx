import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { tableTypeService } from '../../../services/admin/tableTypeService';
import { ITableType, QueryTableTypesParams } from '../../../types/admin/table-type.type';
import Modal from '../../../components/ui/Modal';
import ConfirmModal from '../../../components/ui/ConfirmModal';
import Select from '../../../components/ui/Select';
import AdminCrudShell from '../../../components/Admin/AdminCrudShell';
import { useAdminListState } from '../../../hooks/useAdminListState';
import TableTypeForm, { TableTypeFormData } from './TableTypeForm';

const extractError = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<{ message?: string }>(error) && error.response?.data?.message) {
    return error.response.data.message;
  }
  return fallback;
};

const TableTypes: React.FC = () => {
  const {
    items,
    setItems,
    meta,
    setMeta,
    loading,
    setLoading,
    page,
    setPage,
    limit,
    search,
    handlePageChange,
    handleLimitChange,
    handleSearchChange,
    isModalOpen,
    editingItem,
    isSubmitting,
    setIsSubmitting,
    openModal,
    closeModal,
    deleteTarget,
    setDeleteTarget,
    isDeleting,
    setIsDeleting,
  } = useAdminListState<ITableType>();
  const [capacityFilter, setCapacityFilter] = useState<string>('ALL');

  const fetchTableTypes = useCallback(
    async (showSpinner = true) => {
      try {
        if (showSpinner) setLoading(true);
        const params: QueryTableTypesParams = { page, limit };
        if (search.trim()) params.search = search.trim();
        if (capacityFilter !== 'ALL') params.capacity = Number(capacityFilter);

        const res = await tableTypeService.getTableTypes(params);
        if (Array.isArray(res)) {
          setItems(res);
          setMeta(null);
        } else {
          setItems(res?.data ? res.data : []);
          setMeta(res?.meta ? res.meta : null);
        }
      } catch (error) {
        console.error('Error fetching table types:', error);
        toast.error('Lỗi khi tải danh sách loại bàn');
      } finally {
        if (showSpinner) setLoading(false);
      }
    },
    [page, limit, search, capacityFilter, setItems, setMeta, setLoading],
  );

  useEffect(() => {
    fetchTableTypes();
  }, [fetchTableTypes]);

  const handleCapacityFilterChange = (value: string) => {
    setCapacityFilter(value);
    setPage(1);
  };

  const handleSubmit = async (data: TableTypeFormData) => {
    try {
      setIsSubmitting(true);
      if (editingItem) {
        const res = await tableTypeService.updateTableType(editingItem.id, data);
        const updated = res && typeof res === 'object' && 'data' in res ? res.data : res;
        setItems((prev) =>
          prev.map((t) => (t.id === editingItem.id ? { ...t, ...updated } : t)),
        );
        toast.success('Cập nhật loại bàn thành công!');
        closeModal();
      } else {
        await tableTypeService.createTableType(data);
        toast.success('Thêm loại bàn thành công!');
        closeModal();
        fetchTableTypes(false);
      }
    } catch (error: unknown) {
      toast.error(extractError(error, 'Có lỗi xảy ra!'));
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    try {
      setIsDeleting(true);
      await tableTypeService.deleteTableType(target.id);
      setItems((prev) => prev.filter((t) => t.id !== target.id));
      toast.success(`Xóa loại bàn "${target.name}" thành công!`);
      setDeleteTarget(null);
    } catch (error: unknown) {
      toast.error(extractError(error, 'Xóa loại bàn thất bại!'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AdminCrudShell
      title="Danh sách Loại Bàn"
      subtitle="Quản lý các loại bàn và sức chứa"
      addButtonLabel="Thêm loại bàn"
      onAddClick={() => openModal()}
      search={search}
      searchPlaceholder="Tìm theo tên loại bàn hoặc mô tả..."
      onSearchChange={handleSearchChange}
      filterControl={
        <Select
          size="sm"
          tone="light"
          value={capacityFilter}
          onChange={handleCapacityFilterChange}
          aria-label="Lọc số chỗ ngồi"
          options={[
            { value: 'ALL', label: 'Tất cả số chỗ ngồi' },
            ...[2, 4, 6, 8, 10].map((n) => ({ value: String(n), label: `Bàn ${n} người` })),
          ]}
        />
      }
      loading={loading}
      meta={meta}
      onPageChange={handlePageChange}
      onLimitChange={handleLimitChange}
      modals={
        <>
          <Modal
            isOpen={isModalOpen}
            onClose={closeModal}
            title={editingItem ? 'Sửa loại bàn' : 'Thêm loại bàn mới'}
            maxWidth="max-w-lg"
          >
            <TableTypeForm
              initialData={editingItem}
              onSubmit={handleSubmit}
              onCancel={closeModal}
              isLoading={isSubmitting}
            />
          </Modal>

          <ConfirmModal
            isOpen={Boolean(deleteTarget)}
            onClose={() => setDeleteTarget(null)}
            onConfirm={handleConfirmDelete}
            title="Xác nhận xóa loại bàn"
            message={`Bạn có chắc chắn muốn xóa loại bàn "${deleteTarget?.name ?? ''}"?\n\nChỉ có thể xóa loại bàn khi không có bàn nào đang sử dụng loại bàn này.`}
            confirmText="Xóa loại bàn"
            cancelText="Hủy"
            type="danger"
            isLoading={isDeleting}
          />
        </>
      }
    >
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 text-sm">
            <th className="p-3 font-medium">Tên loại bàn</th>
            <th className="p-3 font-medium">Số chỗ ngồi</th>
            <th className="p-3 font-medium">Mô tả</th>
            <th className="p-3 font-medium text-center">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={4} className="p-4 text-center text-gray-500">
                Không tìm thấy loại bàn nào phù hợp
              </td>
            </tr>
          ) : (
            items.map((type) => (
              <tr
                key={type.id}
                className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
              >
                <td className="p-3 text-sm font-medium text-gray-900">{type.name}</td>
                <td className="p-3 text-sm text-gray-600">{type.capacity} chỗ</td>
                <td className="p-3 text-sm text-gray-600">
                  {type.description ? type.description : '-'}
                </td>
                <td className="p-3 text-sm text-center">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => openModal(type)}
                      className="text-info hover:text-blue-700 font-medium text-xs px-2 py-1 bg-blue-50 rounded hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(type)}
                      className="text-error hover:text-red-700 font-medium text-xs px-2 py-1 bg-red-50 rounded hover:bg-red-100 transition-colors cursor-pointer"
                    >
                      Xóa
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </AdminCrudShell>
  );
};

export default TableTypes;
