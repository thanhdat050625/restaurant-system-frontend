import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios, { AxiosError, AxiosHeaders, InternalAxiosRequestConfig, AxiosResponse } from 'axios';

const BASE_URL = 'https://api.foodhub.test/api';

const makeAxiosResponse = <T,>(
  data: T,
  config: InternalAxiosRequestConfig,
  status = 200,
): AxiosResponse<T> => ({
  data,
  status,
  statusText: 'OK',
  headers: new AxiosHeaders(),
  config,
});

const make401Error = (config: InternalAxiosRequestConfig) =>
  new AxiosError('Unauthorized', '401', config, undefined, {
    status: 401,
    statusText: 'Unauthorized',
    headers: new AxiosHeaders(),
    config,
    data: { message: 'Token expired' },
  });

describe('services/api interceptors', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('VITE_API_URL', BASE_URL);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('configures baseURL, withCredentials, and unwraps response.data', async () => {
    const { default: apiClient } = await import('./api');

    expect(apiClient.defaults.baseURL).toBe(BASE_URL);
    expect(apiClient.defaults.withCredentials).toBe(true);

    let capturedConfig: InternalAxiosRequestConfig | null = null;
    apiClient.defaults.adapter = async (config) => {
      capturedConfig = config;
      return makeAxiosResponse({ success: true, data: { id: 1 } }, config);
    };

    const result = await apiClient.get<{ success: boolean; data: { id: number } }>('/menu-items');
    expect(result).toEqual({ success: true, data: { id: 1 } });
    expect(capturedConfig).not.toBeNull();
    expect(capturedConfig!.url).toBe('/menu-items');
    expect(capturedConfig!.headers.get('Content-Type')).toBe('application/json');
  });

  it('strips Content-Type header when sending FormData', async () => {
    const { default: apiClient } = await import('./api');

    let headerAfterInterceptor: unknown = 'unchanged';
    const probeId = apiClient.interceptors.request.use((config) => {
      headerAfterInterceptor = config.headers.get('Content-Type');
      return config;
    });

    apiClient.defaults.adapter = async (config) => {
      return makeAxiosResponse({ success: true }, config);
    };

    const formData = new FormData();
    formData.append('file', new Blob(['hello'], { type: 'text/plain' }), 'test.txt');

    try {
      await apiClient.post('/uploads/image', formData, {
        transitional: { legacyInterceptorReqResOrdering: false },
      });
      expect(headerAfterInterceptor).toBeUndefined();
    } finally {
      apiClient.interceptors.request.eject(probeId);
    }
  });

  it('passes through non-401 errors without attempting token refresh', async () => {
    const { default: apiClient } = await import('./api');
    const refreshSpy = vi.spyOn(axios, 'post');

    apiClient.defaults.adapter = async (config) => {
      throw new AxiosError('Bad Request', '400', config, undefined, {
        status: 400,
        statusText: 'Bad Request',
        headers: new AxiosHeaders(),
        config,
        data: { message: 'Invalid input' },
      });
    };

    await expect(apiClient.get('/reservations')).rejects.toThrow('Bad Request');
    expect(refreshSpy).not.toHaveBeenCalled();
  });

  it('does not trigger refresh for 401 on /auth/login or /auth/refresh', async () => {
    const { default: apiClient } = await import('./api');
    const refreshSpy = vi.spyOn(axios, 'post');
    const unauthorizedHandler = vi.fn();
    window.addEventListener('auth:unauthorized', unauthorizedHandler);

    apiClient.defaults.adapter = async (config) => {
      throw make401Error(config);
    };

    await expect(apiClient.post('/auth/login', { email: 'a@b.c' })).rejects.toThrow('Unauthorized');
    await expect(apiClient.post('/auth/refresh', {})).rejects.toThrow('Unauthorized');

    expect(refreshSpy).not.toHaveBeenCalled();
    expect(unauthorizedHandler).not.toHaveBeenCalled();
    window.removeEventListener('auth:unauthorized', unauthorizedHandler);
  });

  it('refreshes token once on 401 and replays queued concurrent requests', async () => {
    const { default: apiClient, API_REQUEST_TIMEOUT_MS } = await import('./api');

    let resolveRefresh: (value: unknown) => void = () => {};
    const refreshSpy = vi.spyOn(axios, 'post').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRefresh = resolve;
        }),
    );

    const callCounts = new Map<string, number>();
    apiClient.defaults.adapter = async (config) => {
      const url = config.url ?? '';
      const count = (callCounts.get(url) ?? 0) + 1;
      callCounts.set(url, count);

      if (count === 1) {
        throw make401Error(config);
      }
      return makeAxiosResponse({ ok: true, url }, config);
    };

    const req1 = apiClient.get('/users/me');
    const req2 = apiClient.get('/reservations/my-history');

    await vi.waitFor(() => {
      expect(refreshSpy).toHaveBeenCalledTimes(1);
    });
    expect(refreshSpy).toHaveBeenCalledWith(
      `${BASE_URL}/auth/refresh`,
      {},
      { withCredentials: true, timeout: API_REQUEST_TIMEOUT_MS },
    );

    resolveRefresh({ data: { success: true } });

    const [res1, res2] = await Promise.all([req1, req2]);
    expect(res1).toEqual({ ok: true, url: '/users/me' });
    expect(res2).toEqual({ ok: true, url: '/reservations/my-history' });
  });

  it('dispatches auth:unauthorized and rejects queued requests when refresh fails', async () => {
    const { default: apiClient } = await import('./api');

    const refreshConfig = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
    const refreshError = new AxiosError('Refresh expired', '401', refreshConfig, undefined, {
      status: 401,
      statusText: 'Unauthorized',
      headers: new AxiosHeaders(),
      config: refreshConfig,
      data: { message: 'Refresh expired' },
    });
    let rejectRefresh: (reason?: unknown) => void = () => {};
    let hasRejectRefresh = false;
    vi.spyOn(axios, 'post').mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectRefresh = reject;
          hasRejectRefresh = true;
        }),
    );

    const unauthorizedHandler = vi.fn();
    window.addEventListener('auth:unauthorized', unauthorizedHandler);

    apiClient.defaults.adapter = async (config) => {
      throw make401Error(config);
    };

    const req1 = apiClient.get('/users/me');
    const req2 = apiClient.get('/orders');

    await vi.waitFor(() => {
      expect(hasRejectRefresh).toBe(true);
    });
    rejectRefresh(refreshError);

    await expect(req1).rejects.toThrow('Refresh expired');
    await expect(req2).rejects.toThrow('Refresh expired');
    expect(unauthorizedHandler).toHaveBeenCalledTimes(1);

    window.removeEventListener('auth:unauthorized', unauthorizedHandler);
  });

  it('keeps session and rejects with network message when refresh fails due to network error', async () => {
    const { default: apiClient, API_NETWORK_ERROR_MESSAGE } = await import('./api');

    const refreshConfig = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
    vi.spyOn(axios, 'post').mockRejectedValue(
      new AxiosError('Network Error', 'ERR_NETWORK', refreshConfig),
    );

    const unauthorizedHandler = vi.fn();
    window.addEventListener('auth:unauthorized', unauthorizedHandler);

    apiClient.defaults.adapter = async (config) => {
      throw make401Error(config);
    };

    try {
      await expect(apiClient.get('/users/me')).rejects.toThrow(API_NETWORK_ERROR_MESSAGE);
      expect(unauthorizedHandler).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('auth:unauthorized', unauthorizedHandler);
    }
  });

  it('keeps session and rejects all queued requests when refresh times out', async () => {
    const { default: apiClient, API_TIMEOUT_ERROR_MESSAGE } = await import('./api');

    const refreshConfig = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
    let rejectRefresh: (reason?: unknown) => void = () => {};
    let hasRejectRefresh = false;
    vi.spyOn(axios, 'post').mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectRefresh = reject;
          hasRejectRefresh = true;
        }),
    );

    const unauthorizedHandler = vi.fn();
    window.addEventListener('auth:unauthorized', unauthorizedHandler);

    apiClient.defaults.adapter = async (config) => {
      throw make401Error(config);
    };

    try {
      const req1 = apiClient.get('/users/me');
      const req2 = apiClient.get('/orders');

      await vi.waitFor(() => {
        expect(hasRejectRefresh).toBe(true);
      });
      rejectRefresh(new AxiosError('timeout of 15000ms exceeded', 'ECONNABORTED', refreshConfig));

      await expect(req1).rejects.toThrow(API_TIMEOUT_ERROR_MESSAGE);
      await expect(req2).rejects.toThrow(API_TIMEOUT_ERROR_MESSAGE);
      expect(unauthorizedHandler).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('auth:unauthorized', unauthorizedHandler);
    }
  });

  it('configures default request timeout and translates ECONNABORTED into Vietnamese message', async () => {
    const {
      default: apiClient,
      API_REQUEST_TIMEOUT_MS,
      API_TIMEOUT_ERROR_MESSAGE,
    } = await import('./api');

    expect(apiClient.defaults.timeout).toBe(API_REQUEST_TIMEOUT_MS);

    apiClient.defaults.adapter = async (config) => {
      throw new AxiosError('timeout of 15000ms exceeded', 'ECONNABORTED', config);
    };

    await expect(apiClient.get('/menu-items')).rejects.toThrow(API_TIMEOUT_ERROR_MESSAGE);
  });

  it('translates network errors without response into Vietnamese message instead of raw Network Error', async () => {
    const { default: apiClient, API_NETWORK_ERROR_MESSAGE } = await import('./api');

    apiClient.defaults.adapter = async (config) => {
      throw new AxiosError('Network Error', 'ERR_NETWORK', config);
    };

    await expect(apiClient.get('/menu-categories')).rejects.toThrow(API_NETWORK_ERROR_MESSAGE);
  });

  it('does not overwrite canceled request errors as network failures', async () => {
    const { default: apiClient } = await import('./api');

    apiClient.defaults.adapter = async (config) => {
      throw new AxiosError('canceled', 'ERR_CANCELED', config);
    };

    await expect(apiClient.get('/menu-items')).rejects.toThrow('canceled');
  });
});
