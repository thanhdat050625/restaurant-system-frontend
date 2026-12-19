import React, { useState, useCallback } from 'react';
import { PaginationMeta } from '../types/api-response.type';

export function useAdminListState<T>(initialLimit = 10) {
  const [items, setItems] = useState<T[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(initialLimit);
  const [search, setSearch] = useState<string>('');

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<T | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const [deleteTarget, setDeleteTarget] = useState<T | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const handleLimitChange = useCallback((newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
  }, []);

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  }, []);

  const openModal = useCallback((item?: T) => {
    setEditingItem(item ?? null);
    setIsModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setEditingItem(null);
    setIsModalOpen(false);
  }, []);

  return {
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
  };
}
