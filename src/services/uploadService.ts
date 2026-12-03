import apiClient from './api';
import { ApiResponse } from '../types/api-response.type';

export type UploadFolder = 'branches' | 'categories' | 'items' | 'avatars';

export interface UploadedImageResult {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
}

export const uploadService = {
  uploadImage: async (
    file: File,
    folder: UploadFolder,
    onProgress?: (percent: number) => void,
  ): Promise<UploadedImageResult> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post<ApiResponse<UploadedImageResult>>(
      '/uploads/image',
      formData,
      {
        params: { folder },
        onUploadProgress: (progressEvent: { loaded: number; total?: number }) => {
          if (!onProgress || !progressEvent.total) return;
          const percent = Math.min(100, Math.round((progressEvent.loaded * 100) / progressEvent.total));
          onProgress(percent);
        },
      },
    );

    const payload = (response as unknown as { data?: UploadedImageResult })?.data ?? (response as unknown as UploadedImageResult);
    if (!payload?.url) {
      throw new Error('Máy chủ không trả về đường dẫn ảnh sau khi tải lên.');
    }
    return payload;
  },
};
