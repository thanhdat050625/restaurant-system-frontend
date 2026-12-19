import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, ImagePlus, RefreshCw, Trash2, UploadCloud } from 'lucide-react';
import { UploadFolder, uploadService } from '../../services/uploadService';
import SafeImage from './SafeImage';

const ACCEPTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

interface ImageUploadFieldProps {
  label: string;
  folder: UploadFolder;
  value?: string | null;
  onChange: (url: string | null) => void;
  onUploadingChange?: (isUploading: boolean) => void;
  disabled?: boolean;
  externalError?: string;
  hint?: string;
  emptyLabel?: string;
  variant?: 'card' | 'avatar';
}

function extractUploadError(error: unknown): string {
  const responseMsg = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  if (Array.isArray(responseMsg) && responseMsg.length > 0) {
    return responseMsg.join(', ');
  }
  if (typeof responseMsg === 'string' && responseMsg.trim().length > 0) {
    return responseMsg;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return 'Tải ảnh lên thất bại. Vui lòng thử lại.';
}

function validateImageFile(file: File): string | null {
  if (!ACCEPTED_MIME_TYPES.has(file.type)) {
    return 'Định dạng ảnh không hợp lệ. Vui lòng chọn tệp JPG, PNG hoặc WEBP.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'Dung lượng ảnh vượt quá 5MB. Vui lòng chọn ảnh nhẹ hơn.';
  }
  return null;
}

function getDropzoneBorderClass(errorMessage: string | null, isDragging: boolean): string {
  if (errorMessage) {
    return 'border-red-400 bg-red-50/40 dark:border-red-700 dark:bg-red-950/20';
  }
  if (isDragging) {
    return 'border-primary bg-primary/5 dark:bg-primary/10';
  }
  return 'border-gray-300 dark:border-slate-700 bg-gray-50/70 dark:bg-slate-800/60 hover:border-primary/60';
}

interface ImageUploadPreviewProps {
  previewUrl: string;
  label: string;
  variant: 'card' | 'avatar';
  isUploading: boolean;
  progress: number;
  disabled: boolean;
  onChangeImage: () => void;
  onRemoveImage: () => void;
}

const ImageUploadPreview: React.FC<ImageUploadPreviewProps> = ({
  previewUrl,
  label,
  variant,
  isUploading,
  progress,
  disabled,
  onChangeImage,
  onRemoveImage,
}) => {
  const isActionDisabled = disabled || isUploading;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
      <div
        className={`relative overflow-hidden border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 shrink-0 ${
          variant === 'avatar'
            ? 'w-20 h-20 rounded-2xl mx-auto sm:mx-0'
            : 'w-full sm:w-32 h-32 sm:h-24 rounded-xl'
        }`}
      >
        <SafeImage
          src={previewUrl}
          alt={label}
          fallbackType={variant === 'avatar' ? 'avatar' : 'dish'}
          className="w-full h-full object-cover"
        />
        {isUploading && (
          <div className="absolute inset-0 bg-slate-900/60 flex flex-col items-center justify-center p-2 text-white gap-1.5">
            <RefreshCw size={18} className="animate-spin" aria-hidden="true" />
            <span className="text-xs font-semibold">
              {progress > 0 ? `${progress}%` : 'Đang tải...'}
            </span>
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0 space-y-2.5">
        {isUploading ? (
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
              Đang tải ảnh lên hệ thống...
            </p>
            <progress
              value={progress}
              max={100}
              aria-label="Tiến độ tải ảnh lên"
              className="w-full h-2 rounded-full overflow-hidden accent-primary"
            />
          </div>
        ) : (
          <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
            Ảnh đã sẵn sàng để lưu cùng biểu mẫu.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isActionDisabled}
            onClick={onChangeImage}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-slate-600 hover:border-primary hover:text-primary transition-colors cursor-pointer disabled:opacity-50"
          >
            <ImagePlus size={15} aria-hidden="true" />
            <span>Đổi ảnh</span>
          </button>

          <button
            type="button"
            disabled={isActionDisabled}
            onClick={onRemoveImage}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/60 hover:bg-red-100 dark:hover:bg-red-950/70 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Trash2 size={15} aria-hidden="true" />
            <span>Xóa ảnh</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface ImageUploadEmptyProps {
  inputId: string;
  disabled: boolean;
  isUploading: boolean;
  emptyLabel: string;
  progress: number;
}

const ImageUploadEmpty: React.FC<ImageUploadEmptyProps> = ({
  inputId,
  disabled,
  isUploading,
  emptyLabel,
  progress,
}) => (
  <label
    htmlFor={inputId}
    className={`w-full py-4 flex flex-col items-center justify-center gap-2 text-center ${
      disabled || isUploading ? 'cursor-not-allowed' : 'cursor-pointer'
    }`}
  >
    <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
      {isUploading ? (
        <RefreshCw size={22} className="animate-spin" aria-hidden="true" />
      ) : (
        <UploadCloud size={22} aria-hidden="true" />
      )}
    </div>
    <div className="space-y-0.5">
      <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
        {isUploading ? 'Đang tải ảnh lên...' : emptyLabel}
      </p>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Nhấn để duyệt tệp từ thiết bị hoặc kéo thả vào đây
      </p>
    </div>
    {isUploading && (
      <progress
        value={progress}
        max={100}
        aria-label="Tiến độ tải ảnh lên"
        className="w-48 h-2 mt-1 accent-primary"
      />
    )}
  </label>
);

export const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  label,
  folder,
  value,
  onChange,
  onUploadingChange,
  disabled = false,
  externalError,
  hint = 'Hỗ trợ JPG, PNG, WEBP tối đa 5MB.',
  emptyLabel = 'Kéo thả hoặc nhấn để chọn ảnh tải lên',
  variant = 'card',
}) => {
  const inputId = useId();
  const labelId = useId();
  const hintId = useId();
  const errorId = useId();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const clearObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setLocalPreview(null);
  };

  const handleSelectedFile = async (file: File | undefined) => {
    if (!file || disabled || isUploading) return;

    setLocalError(null);

    const validationError = validateImageFile(file);
    if (validationError) {
      setLocalError(validationError);
      return;
    }

    clearObjectUrl();
    const objectUrl = URL.createObjectURL(file);
    objectUrlRef.current = objectUrl;
    setLocalPreview(objectUrl);

    setIsUploading(true);
    setProgress(0);
    onUploadingChange?.(true);

    try {
      const result = await uploadService.uploadImage(file, folder, setProgress);
      onChange(result.url);
      clearObjectUrl();
    } catch (error) {
      setLocalError(extractUploadError(error));
      clearObjectUrl();
    } finally {
      setIsUploading(false);
      setProgress(0);
      onUploadingChange?.(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = () => {
    if (disabled || isUploading) return;
    setLocalError(null);
    clearObjectUrl();
    onChange(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled && !isUploading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isUploading) return;
    const droppedFile = e.dataTransfer.files?.[0];
    void handleSelectedFile(droppedFile);
  };

  const trimmedValue = value && value.trim().length > 0 ? value.trim() : null;
  const previewUrl = localPreview || trimmedValue;
  const errorMessage = localError || externalError || null;
  const describedBy = errorMessage ? `${hintId} ${errorId}` : hintId;
  const dropzoneBorderClass = getDropzoneBorderClass(errorMessage, isDragging);

  return (
    <div className="space-y-1.5">
      <span
        id={labelId}
        className="block text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider"
      >
        {label}
      </span>

      <p id={hintId} className="text-xs text-gray-500 dark:text-gray-400">
        {hint}
      </p>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-xl border-2 border-dashed transition-colors p-3 sm:p-4 focus-within:ring-2 focus-within:ring-primary/30 ${dropzoneBorderClass} ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
      >
        <input
          ref={fileInputRef}
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={disabled || isUploading}
          tabIndex={previewUrl ? -1 : 0}
          aria-labelledby={labelId}
          aria-invalid={errorMessage ? 'true' : 'false'}
          aria-describedby={describedBy}
          onChange={(e) => void handleSelectedFile(e.target.files?.[0])}
          className="sr-only"
        />

        {previewUrl ? (
          <ImageUploadPreview
            previewUrl={previewUrl}
            label={label}
            variant={variant}
            isUploading={isUploading}
            progress={progress}
            disabled={disabled}
            onChangeImage={() => fileInputRef.current?.click()}
            onRemoveImage={handleRemoveImage}
          />
        ) : (
          <ImageUploadEmpty
            inputId={inputId}
            disabled={disabled}
            isUploading={isUploading}
            emptyLabel={emptyLabel}
            progress={progress}
          />
        )}
      </div>

      {errorMessage && (
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
        >
          <AlertCircle size={14} aria-hidden="true" className="shrink-0" />
          <span>{errorMessage}</span>
        </p>
      )}
    </div>
  );
};

export default ImageUploadField;
