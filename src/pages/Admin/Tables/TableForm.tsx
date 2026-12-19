import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { ITable } from '../../../types/admin/table.type';
import { IBranch } from '../../../types/admin/branch.type';
import { ITableType } from '../../../types/admin/table-type.type';
import FormActions from '../../../components/Admin/FormActions';
import {
  BranchAndTableTypeFields,
  FORM_INPUT_CLASS,
  FORM_LABEL_CLASS,
  TableFloorField,
  TableNoteField,
  TableStatusField,
} from './TableCommonFields';

const tableSchema = z.object({
  tableNumber: z.string().min(1, 'Số bàn là bắt buộc'),
  floor: z.number().min(0, 'Tầng phải lớn hơn hoặc bằng 0'),
  status: z.enum(['AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'DIRTY']),
  note: z.string().optional(),
  branchId: z.string().min(1, 'Vui lòng chọn chi nhánh'),
  tableTypeId: z.string().min(1, 'Vui lòng chọn loại bàn'),
});

export type TableFormData = z.infer<typeof tableSchema>;

interface TableFormProps {
  initialData?: ITable | null;
  branches: IBranch[];
  tableTypes: ITableType[];
  onSubmit: (data: TableFormData) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
  selectedBranchId?: string;
}

const TableForm: React.FC<TableFormProps> = ({
  initialData,
  branches,
  tableTypes,
  onSubmit,
  onCancel,
  isLoading = false,
  selectedBranchId = '',
}) => {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TableFormData>({
    resolver: zodResolver(tableSchema),
    defaultValues: {
      tableNumber: '',
      floor: 1,
      status: 'AVAILABLE',
      note: '',
      branchId: '',
      tableTypeId: '',
    },
  });

  useEffect(() => {
    if (initialData) {
      reset({
        tableNumber: initialData.tableNumber,
        floor: initialData.floor,
        status: initialData.status,
        note: initialData.note ? initialData.note : '',
        branchId: initialData.branchId,
        tableTypeId: initialData.tableTypeId,
      });
    } else {
      const defaultBranchId = branches.length > 0 ? branches[0].id : '';
      reset({
        tableNumber: '',
        floor: 1,
        status: 'AVAILABLE',
        note: '',
        branchId: selectedBranchId ? selectedBranchId : defaultBranchId,
        tableTypeId: tableTypes.length > 0 ? tableTypes[0].id : '',
      });
    }
  }, [initialData, branches, tableTypes, selectedBranchId, reset]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 font-sans">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={FORM_LABEL_CLASS}>
            Số/Tên Bàn <span className="text-red-500">*</span>
          </label>
          <input
            {...register('tableNumber')}
            className={FORM_INPUT_CLASS}
            placeholder="VD: B01, T1-01..."
          />
          {errors.tableNumber && (
            <p className="mt-1 text-xs text-red-600 font-medium">{errors.tableNumber.message}</p>
          )}
        </div>
        <TableFloorField register={register} errors={errors} />
      </div>

      <BranchAndTableTypeFields
        control={control}
        errors={errors}
        branches={branches}
        tableTypes={tableTypes}
      />

      <TableStatusField control={control} errors={errors} />

      <TableNoteField
        register={register}
        errors={errors}
        label="Ghi chú (Note)"
        placeholder="Ghi chú thêm về bàn này..."
      />

      <FormActions
        onCancel={onCancel}
        isLoading={isLoading}
        submitLabel={initialData ? 'Lưu thay đổi' : 'Thêm mới'}
      />
    </form>
  );
};

export default TableForm;
