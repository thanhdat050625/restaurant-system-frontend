import React from 'react';
import {
  Control,
  Controller,
  FieldErrors,
  FieldValues,
  Path,
  UseFormRegister,
} from 'react-hook-form';
import Select from '../../../components/ui/Select';
import { IBranch } from '../../../types/admin/branch.type';
import { ITableType } from '../../../types/admin/table-type.type';

const TABLE_STATUS_OPTIONS = [
  { value: 'AVAILABLE', label: 'Bàn trống', description: 'Available' },
  { value: 'OCCUPIED', label: 'Đang phục vụ', description: 'Occupied' },
  { value: 'MAINTENANCE', label: 'Đang bảo trì', description: 'Maintenance' },
  { value: 'DIRTY', label: 'Cần dọn dẹp', description: 'Dirty' },
];

export const FORM_INPUT_CLASS =
  'w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-hidden transition-all shadow-2xs';

export const FORM_LABEL_CLASS =
  'block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5';

export interface BaseTableFields extends FieldValues {
  branchId: string;
  tableTypeId: string;
  floor: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'DIRTY';
  note?: string;
}

interface BranchAndTableTypeFieldsProps<T extends BaseTableFields> {
  control: Control<T>;
  errors: FieldErrors<T>;
  branches: IBranch[];
  tableTypes: ITableType[];
}

export function BranchAndTableTypeFields<T extends BaseTableFields>({
  control,
  errors,
  branches,
  tableTypes,
}: BranchAndTableTypeFieldsProps<T>) {
  const branchError = errors.branchId?.message as string | undefined;
  const tableTypeError = errors.tableTypeId?.message as string | undefined;

  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className={FORM_LABEL_CLASS}>
          Chi nhánh <span className="text-red-500">*</span>
        </label>
        <Controller
          name={'branchId' as Path<T>}
          control={control}
          render={({ field }) => (
            <Select
              tone="light"
              value={typeof field.value === 'string' ? field.value : ''}
              onBlur={field.onBlur}
              onChange={field.onChange}
              invalid={Boolean(branchError)}
              placeholder="Chọn chi nhánh"
              options={branches.map((b) => ({ value: b.id, label: b.name }))}
            />
          )}
        />
        {branchError && <p className="mt-1 text-xs text-red-600 font-medium">{branchError}</p>}
      </div>

      <div>
        <label className={FORM_LABEL_CLASS}>
          Loại bàn <span className="text-red-500">*</span>
        </label>
        <Controller
          name={'tableTypeId' as Path<T>}
          control={control}
          render={({ field }) => (
            <Select
              tone="light"
              value={typeof field.value === 'string' ? field.value : ''}
              onBlur={field.onBlur}
              onChange={field.onChange}
              invalid={Boolean(tableTypeError)}
              placeholder="Chọn loại bàn"
              options={tableTypes.map((t) => ({
                value: t.id,
                label: t.name,
                description: `${t.capacity} chỗ ngồi`,
              }))}
            />
          )}
        />
        {tableTypeError && (
          <p className="mt-1 text-xs text-red-600 font-medium">{tableTypeError}</p>
        )}
      </div>
    </div>
  );
}

interface TableFloorFieldProps<T extends BaseTableFields> {
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
}

export function TableFloorField<T extends BaseTableFields>({
  register,
  errors,
}: TableFloorFieldProps<T>) {
  const floorError = errors.floor?.message as string | undefined;

  return (
    <div>
      <label className={FORM_LABEL_CLASS}>
        Tầng <span className="text-red-500">*</span>
      </label>
      <input
        type="number"
        min="0"
        {...register('floor' as Path<T>, { valueAsNumber: true })}
        className={FORM_INPUT_CLASS}
      />
      {floorError && <p className="mt-1 text-xs text-red-600 font-medium">{floorError}</p>}
    </div>
  );
}

interface TableStatusFieldProps<T extends BaseTableFields> {
  control: Control<T>;
  errors: FieldErrors<T>;
}

export function TableStatusField<T extends BaseTableFields>({
  control,
  errors,
}: TableStatusFieldProps<T>) {
  const statusError = errors.status?.message as string | undefined;

  return (
    <div>
      <label className={FORM_LABEL_CLASS}>Trạng thái</label>
      <Controller
        name={'status' as Path<T>}
        control={control}
        render={({ field }) => (
          <Select
            tone="light"
            value={typeof field.value === 'string' ? field.value : ''}
            onBlur={field.onBlur}
            onChange={field.onChange}
            options={TABLE_STATUS_OPTIONS}
          />
        )}
      />
      {statusError && <p className="mt-1 text-xs text-red-600 font-medium">{statusError}</p>}
    </div>
  );
}

interface TableNoteFieldProps<T extends BaseTableFields> {
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  label: string;
  placeholder: string;
}

export function TableNoteField<T extends BaseTableFields>({
  register,
  errors,
  label,
  placeholder,
}: TableNoteFieldProps<T>) {
  const noteError = errors.note?.message as string | undefined;

  return (
    <div>
      <label className={FORM_LABEL_CLASS}>{label}</label>
      <textarea
        {...register('note' as Path<T>)}
        rows={2}
        className={`${FORM_INPUT_CLASS} custom-scrollbar resize-none`}
        placeholder={placeholder}
      />
      {noteError && <p className="mt-1 text-xs text-red-600 font-medium">{noteError}</p>}
    </div>
  );
}
