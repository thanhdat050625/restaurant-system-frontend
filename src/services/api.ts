import axios, {
  AxiosError,
  InternalAxiosRequestConfig,
  AxiosResponse,
} from 'axios';

// Định nghĩa lại module axios để ép kiểu trả về trực tiếp là generic T (data từ BE)
// chứ không còn bị bọc trong AxiosResponse nữa.
declare module 'axios' {
  export interface AxiosInstance {
    request<T = unknown, R = T, D = unknown>(config: AxiosRequestConfig<D>): Promise<R>;
    get<T = unknown, R = T, D = unknown>(url: string, config?: AxiosRequestConfig<D>): Promise<R>;
    delete<T = unknown, R = T, D = unknown>(url: string, config?: AxiosRequestConfig<D>): Promise<R>;
    head<T = unknown, R = T, D = unknown>(url: string, config?: AxiosRequestConfig<D>): Promise<R>;
    options<T = unknown, R = T, D = unknown>(url: string, config?: AxiosRequestConfig<D>): Promise<R>;
    post<T = unknown, R = T, D = unknown>(url: string, data?: D, config?: AxiosRequestConfig<D>): Promise<R>;
    put<T = unknown, R = T, D = unknown>(url: string, data?: D, config?: AxiosRequestConfig<D>): Promise<R>;
    patch<T = unknown, R = T, D = unknown>(url: string, data?: D, config?: AxiosRequestConfig<D>): Promise<R>;
  }
}

const API_BASE_URL = import.meta.env.VITE_API_URL;

export const API_REQUEST_TIMEOUT_MS = 15_000;
export const API_TIMEOUT_ERROR_MESSAGE =
  'Yêu cầu tới máy chủ quá thời gian chờ. Vui lòng thử lại.';
export const API_NETWORK_ERROR_MESSAGE =
  'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_REQUEST_TIMEOUT_MS,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  // Để trình duyệt tự gắn boundary multipart/form-data khi gửi FormData
  if (config.data instanceof FormData && config.headers) {
    if (typeof (config.headers as { delete?: (name: string) => void }).delete === 'function') {
      (config.headers as { delete: (name: string) => void }).delete('Content-Type');
    } else {
      delete config.headers['Content-Type'];
    }
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: string | null) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

const classifyNetworkError = (error: AxiosError): AxiosError => {
  if (error.response || axios.isCancel(error) || error.code === 'ERR_CANCELED') {
    return error;
  }

  if (error.code === 'ECONNABORTED') {
    error.message = API_TIMEOUT_ERROR_MESSAGE;
    return error;
  }

  error.message = API_NETWORK_ERROR_MESSAGE;
  return error;
};

type RetryableRequestConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const refreshTokenAndRetry = async (originalRequest: RetryableRequestConfig) => {
  if (isRefreshing) {
    // Đưa vào hàng đợi nếu đang có request refresh khác chạy
    return new Promise((resolve, reject) => {
      failedQueue.push({ resolve, reject });
    }).then(() => apiClient(originalRequest));
  }

  originalRequest._retry = true;
  isRefreshing = true;

  try {
    await axios.post(
      `${API_BASE_URL}/auth/refresh`,
      {},
      { withCredentials: true, timeout: API_REQUEST_TIMEOUT_MS },
    );

    isRefreshing = false;
    processQueue(null, 'refreshed');

    return apiClient(originalRequest);
  } catch (err) {
    const refreshError = axios.isAxiosError(err) ? classifyNetworkError(err) : err;
    isRefreshing = false;
    processQueue(refreshError, null);

    // Chỉ hủy phiên khi máy chủ từ chối refresh token, không hủy khi rớt mạng
    const status = axios.isAxiosError(err) ? err.response?.status : undefined;
    if (status === 401 || status === 403) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    return Promise.reject(refreshError);
  }
};

apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    // Interceptor chặn lại và trả về data
    return response.data;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      if (originalRequest.url?.includes('/auth/login') || originalRequest.url?.includes('/auth/refresh')) {
        return Promise.reject(error);
      }
      return refreshTokenAndRetry(originalRequest);
    }

    return Promise.reject(classifyNetworkError(error));
  }
);

export default apiClient;