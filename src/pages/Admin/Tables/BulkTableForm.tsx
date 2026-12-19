import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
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

const bulkTableSchema = z.object({
  branchId: z.string().min(1, 'Vui lòng chọn chi nhánh'),
  tableTypeId: z.string().min(1, 'Vui lòng chọn loại bàn'),
  quantity: z.number().min(1, 'Số lượng phải lớn hơn hoặc bằng 1').max(100, 'Không tạo quá 100 bàn cùng lúc'),
  startNumber: z.number().min(1, 'Số bắt đầu phải lớn hơn hoặc bằng 1'),
  prefix: z.string().min(1, 'Tiền tố là bắt buộc (VD: T, B, VIP)'),
  floor: z.number().min(0, 'Tầng phải lớn hơn hoặc bằng 0'),
  status: z.enum(['AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'DIRTY']),
  note: z.string().optional(),
});

export type BulkTableFormData = z.infer<typeof bulkTableSchema>;

interface BulkTableFormProps {
  branches: IBranch[];
  tableTypes: ITableType[];
  onSubmit: (data: BulkTableFormData) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
  selectedBranchId?: string;
}

const buildBulkDefaults = (
  selectedBranchId: string,
  branches: IBranch[],
  tableTypes: ITableType[],
): BulkTableFormData => {
  const defaultBranchId = branches.length > 0 ? branches[0].id : '';
  return {
    branchId: selectedBranchId ? selectedBranchId : defaultBranchId,
    tableTypeId: tableTypes.length > 0 ? tableTypes[0].id : '',
    quantity: 1,
    startNumber: 1,
    prefix: 'T1',
    floor: 1,
    status: 'AVAILABLE',
    note: '',
  };
};

const BulkTableForm: React.FC<BulkTableFormProps> = ({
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
    watch,
    setValue,
    formState: { errors },
  } = useForm<BulkTableFormData>({
    resolver: zodResolver(bulkTableSchema),
    defaultValues: buildBulkDefaults(selectedBranchId, branches, tableTypes),
  });

  useEffect(() => {
    reset(buildBulkDefaults(selectedBranchId, branches, tableTypes));
  }, [branches, tableTypes, selectedBranchId, reset]);

  const selectedTableTypeId = watch('tableTypeId');
  const selectedFloor = watch('floor');
  const watchedPrefix = watch('prefix') || 'T1';
  const watchedStartNumber = watch('startNumber') || 1;
  const watchedQuantity = watch('quantity') || 5;

  useEffect(() => {
    let base = 'T';
    if (selectedTableTypeId) {
      const selectedType = tableTypes.find((t) => t.id === selectedTableTypeId);
      if (selectedType && selectedType.name.toUpperCase().includes('VIP')) {
        base = 'VIP';
      }
    }
    const floorNum = Number(selectedFloor);
    const prefixVal = !Number.isNaN(floorNum) ? `${base}${floorNum}` : `${base}1`;
    setValue('prefix', prefixVal, { shouldValidate: true });
  }, [selectedTableTypeId, selectedFloor, tableTypes, setValue]);

  const sampleCount = Math.min(Math.max(watchedQuantity, 1), 4);
  const sampleTables = Array.from({ length: sampleCount }).map((_, i) => {
    const num = (watchedStartNumber || 1) + i;
    const formatted = num < 10 ? `0${num}` : `${num}`;
    return `${watchedPrefix}${formatted}`;
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 font-sans">
      <BranchAndTableTypeFields
        control={control}
        errors={errors}
        branches={branches}
        tableTypes={tableTypes}
      />

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className={FORM_LABEL_CLASS}>
            Tiền tố <span className="text-red-500">*</span>
          </label>
          <input
            {...register('prefix')}
            readOnly
            tabIndex={-1}
            className="w-full px-3.5 py-2.5 bg-gray-100 border border-gray-300 rounded-xl text-sm text-gray-500 cursor-not-allowed outline-hidden transition-all shadow-2xs"
            placeholder="VD: T, B, VIP"
          />
          {errors.prefix && (
            <p className="mt-1 text-xs text-red-600 font-medium">{errors.prefix.message}</p>
          )}
        </div>
        <div>
          <label className={FORM_LABEL_CLASS}>
            Số lượng <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            min="1"
            {...register('quantity', { valueAsNumber: true })}
            className={FORM_INPUT_CLASS}
          />
          {errors.quantity && (
            <p className="mt-1 text-xs text-red-600 font-medium">{errors.quantity.message}</p>
          )}
        </div>
        <div>
          <label className={FORM_LABEL_CLASS}>
            Số bắt đầu <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            min="1"
            {...register('startNumber', { valueAsNumber: true })}
            className={FORM_INPUT_CLASS}
          />
          {errors.startNumber && (
            <p className="mt-1 text-xs text-red-600 font-medium">{errors.startNumber.message}</p>
          )}
        </div>
      </div>

      <p className="text-xs text-gray-600 dark:text-gray-300 italic bg-gray-50 dark:bg-dark-surface/60 p-2.5 rounded-lg border border-gray-200 dark:border-dark-border">
        Ví dụ: Tầng {Number.isFinite(selectedFloor) ? selectedFloor : 1}, Tiền tố &quot;{watchedPrefix}&quot;, Bắt đầu &quot;{watchedStartNumber}&quot; sẽ tự sinh các bàn: {sampleTables.join(', ')}...
      </p>

      <div className="grid grid-cols-2 gap-4">
        <TableFloorField register={register} errors={errors} />
        <TableStatusField control={control} errors={errors} />
      </div>

      <TableNoteField
        register={register}
        errors={errors}
        label="Ghi chú chung (Note)"
        placeholder="Ghi chú thêm cho nhóm bàn này..."
      />

      <FormActions
        onCancel={onCancel}
        isLoading={isLoading}
        submitLabel="Tạo hàng loạt"
      />
    </form>
  );
};

export default BulkTableForm;
