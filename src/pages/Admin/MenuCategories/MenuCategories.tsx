import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { menuCategoryService } from '../../../services/admin/menuCategory.service';
import { MenuCategory, QueryMenuCategoriesParams } from '../../../types/menuCategory.type';
import Modal from '../../../components/ui/Modal';
import ConfirmModal from '../../../components/ui/ConfirmModal';
import SafeImage from '../../../components/common/SafeImage';
import Select from '../../../components/ui/Select';
import AdminCrudShell from '../../../components/Admin/AdminCrudShell';
import { useAdminListState } from '../../../hooks/useAdminListState';
import MenuCategoryForm, { MenuCategoryFormData } from './MenuCategoryForm';

const extractError = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<{ message?: string }>(error) && error.response?.data?.message) {
    return error.response.data.message;
  }
  return fallback;
};

const MenuCategories: React.FC = () => {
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
  } = useAdminListState<MenuCategory>();
  const [activeFilter, setActiveFilter] = useState<string>('ALL');

  const fetchCategories = useCallback(
    async (showSpinner = true) => {
      try {
        if (showSpinner) setLoading(true);
        const params: QueryMenuCategoriesParams = {
          page,
          limit,
          includeInactive: true,
        };

        if (search.trim()) {
          params.search = search.trim();
        }
        if (activeFilter === 'ACTIVE') {
          params.isActive = true;
        } else if (activeFilter === 'INACTIVE') {
          params.isActive = false;
        }

        const res = await menuCategoryService.getAll(params);
        if (Array.isArray(res)) {
          setItems(res);
          setMeta(null);
        } else {
          setItems(res.data ? res.data : []);
          setMeta(res.meta ? res.meta : null);
        }
      } catch (error) {
        console.error('Error fetching categories:', error);
        toast.error('Lỗi khi tải danh mục');
      } finally {
        if (showSpinner) setLoading(false);
      }
    },
    [page, limit, search, activeFilter, setItems, setMeta, setLoading],
  );

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleActiveFilterChange = (value: string) => {
    setActiveFilter(value);
    setPage(1);
  };

  const handleSubmit = async (data: MenuCategoryFormData) => {
    try {
      setIsSubmitting(true);
      if (editingItem) {
        const res = await menuCategoryService.update(editingItem.id, data);
        const updated = res && typeof res === 'object' && 'data' in res ? res.data : res;
        setItems((prev) =>
          prev.map((c) => (c.id === editingItem.id ? { ...c, ...updated } : c)),
        );
        toast.success('Cập nhật danh mục thành công!');
        closeModal();
      } else {
        await menuCategoryService.create(data);
        toast.success('Thêm danh mục thành công!');
        closeModal();
        fetchCategories(false);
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
      await menuCategoryService.delete(target.id);
      setItems((prev) =>
        prev.map((c) => (c.id === target.id ? { ...c, isActive: false } : c)),
      );
      toast.success(`Đã ẩn danh mục "${target.name}" thành công!`);
      setDeleteTarget(null);
    } catch (error: unknown) {
      toast.error(extractError(error, 'Ẩn danh mục thất bại!'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRestore = async (category: MenuCategory) => {
    try {
      await menuCategoryService.update(category.id, { isActive: true });
      setItems((prev) =>
        prev.map((c) => (c.id === category.id ? { ...c, isActive: true } : c)),
      );
      toast.success(`Đã hiển thị lại danh mục "${category.name}"!`);
    } catch (error: unknown) {
      toast.error(extractError(error, 'Khôi phục hiển thị thất bại!'));
    }
  };

  return (
    <AdminCrudShell
      title="Danh mục món ăn"
      subtitle="Quản lý các nhóm danh mục món ăn trong thực đơn"
      addButtonLabel="Thêm danh mục"
      onAddClick={() => openModal()}
      search={search}
      searchPlaceholder="Tìm theo tên danh mục..."
      onSearchChange={handleSearchChange}
      filterControl={
        <Select
          size="sm"
          tone="light"
          value={activeFilter}
          onChange={handleActiveFilterChange}
          aria-label="Lọc trạng thái hiển thị"
          options={[
            { value: 'ALL', label: 'Tất cả trạng thái hiển thị' },
            { value: 'ACTIVE', label: 'Đang hiển thị' },
            { value: 'INACTIVE', label: 'Đang ẩn' },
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
            title={editingItem ? 'Sửa danh mục' : 'Thêm danh mục mới'}
            maxWidth="max-w-xl"
          >
            <MenuCategoryForm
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
            title="Xác nhận ẩn danh mục"
            message={`Bạn có chắc chắn muốn ẩn danh mục "${deleteTarget?.name ?? ''}"?\n\nCác món ăn trong danh mục này sẽ không bị xóa nhưng danh mục sẽ không hiển thị trên thực đơn của khách hàng.`}
            confirmText="Ẩn danh mục"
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
            <th className="p-3 font-medium">Ảnh</th>
            <th className="p-3 font-medium">Tên danh mục</th>
            <th className="p-3 font-medium text-center">Thứ tự hiển thị</th>
            <th className="p-3 font-medium text-center">Trạng thái</th>
            <th className="p-3 font-medium text-center">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={5} className="p-4 text-center text-gray-500">
                Không tìm thấy danh mục nào phù hợp
              </td>
            </tr>
          ) : (
            items.map((category) => (
              <tr
                key={category.id}
                className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
              >
                <td className="p-3">
                  <SafeImage
                    src={category.imageUrl}
                    alt={category.name}
                    fallbackType="category"
                    className="w-12 h-12 rounded object-cover border"
                    fallbackNode={
                      <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center text-gray-400 text-xs">
                        No img
                      </div>
                    }
                  />
                </td>
                <td className="p-3 text-sm font-medium text-gray-900">{category.name}</td>
                <td className="p-3 text-sm text-center">{category.order}</td>
                <td className="p-3 text-sm text-center">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      category.isActive
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {category.isActive ? 'Hiển thị' : 'Đang ẩn'}
                  </span>
                </td>
                <td className="p-3 text-sm text-center">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => openModal(category)}
                      className="text-info hover:text-blue-700 font-medium text-xs px-2 py-1 bg-blue-50 rounded hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      Sửa
                    </button>
                    {category.isActive ? (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(category)}
                        className="text-error hover:text-red-700 font-medium text-xs px-2 py-1 bg-red-50 rounded hover:bg-red-100 transition-colors cursor-pointer"
                        title="Ẩn danh mục khỏi thực đơn"
                      >
                        Ẩn
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRestore(category)}
                        className="text-green-600 hover:text-green-700 font-medium text-xs px-2 py-1 bg-green-50 rounded hover:bg-green-100 transition-colors cursor-pointer"
                        title="Khôi phục hiển thị danh mục"
                      >
                        Hiện lại
                      </button>
                    )}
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

export default MenuCategories;
