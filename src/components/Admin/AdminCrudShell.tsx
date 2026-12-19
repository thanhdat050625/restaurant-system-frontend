import React from 'react';
import { Filter, Plus, Search } from 'lucide-react';
import { PaginationMeta } from '../../types/api-response.type';
import Pagination from '../common/Pagination';

interface AdminCrudShellProps {
  title: string;
  subtitle: string;
  addButtonLabel: string;
  onAddClick: () => void;
  search: string;
  searchPlaceholder: string;
  onSearchChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  filterControl?: React.ReactNode;
  loading: boolean;
  meta: PaginationMeta | null;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  children: React.ReactNode;
  modals?: React.ReactNode;
}

const AdminCrudShell: React.FC<AdminCrudShellProps> = ({
  title,
  subtitle,
  addButtonLabel,
  onAddClick,
  search,
  searchPlaceholder,
  onSearchChange,
  filterControl,
  loading,
  meta,
  onPageChange,
  onLimitChange,
  children,
  modals,
}) => (
  <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 space-y-6">
    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
      <div>
        <h2 className="text-xl font-bold text-gray-800">{title}</h2>
        <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
      </div>
      <button
        type="button"
        onClick={onAddClick}
        className="bg-primary text-white px-4 py-2.5 rounded-lg hover:bg-primary-dark transition-colors text-sm font-medium flex items-center gap-2 self-start sm:self-auto shadow-sm cursor-pointer"
      >
        <Plus size={18} />
        <span>{addButtonLabel}</span>
      </button>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-gray-50 p-3 rounded-lg border border-gray-200">
      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={onSearchChange}
          placeholder={searchPlaceholder}
          className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-300 rounded-md focus:ring-primary focus:border-primary outline-none"
        />
      </div>

      {filterControl && (
        <div className="flex items-center gap-2">
          <Filter size={18} className="text-gray-400 shrink-0" />
          {filterControl}
        </div>
      )}
    </div>

    {loading ? (
      <div className="text-center py-10">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
      </div>
    ) : (
      <>
        <div className="overflow-x-auto">{children}</div>
        <Pagination meta={meta} onPageChange={onPageChange} onLimitChange={onLimitChange} />
      </>
    )}

    {modals}
  </div>
);

export default AdminCrudShell;
