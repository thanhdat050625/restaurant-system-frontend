import React from 'react';

interface FormActionsProps {
  onCancel?: () => void;
  isLoading?: boolean;
  disabled?: boolean;
  submitLabel: string;
  cancelLabel?: string;
}

const FormActions: React.FC<FormActionsProps> = ({
  onCancel,
  isLoading = false,
  disabled = false,
  submitLabel,
  cancelLabel = 'Hủy',
}) => {
  const isDisabled = isLoading || disabled;

  return (
    <div className="pt-4 flex items-center justify-end gap-3 border-t mt-6 border-gray-100">
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          disabled={isDisabled}
          className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-200 transition-colors disabled:opacity-50 cursor-pointer"
        >
          {cancelLabel}
        </button>
      )}
      <button
        type="submit"
        disabled={isDisabled}
        className="px-5 py-2.5 text-sm font-semibold text-white bg-primary hover:bg-primary-dark rounded-xl shadow-xs transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer"
      >
        {isLoading && (
          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        )}
        <span>{submitLabel}</span>
      </button>
    </div>
  );
};

export default FormActions;
