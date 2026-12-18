import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const API_URL = 'https://api.foodhub.test/api';

describe('services/clientErrorReporter', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.resetModules();
    fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('VITE_API_URL', API_URL);
    vi.stubEnv('DEV', false);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('sends expected JSON payload via fetch with keepalive and credentials omit', async () => {
    const { installGlobalErrorHandlers, reportClientError } = await import('./clientErrorReporter');
    installGlobalErrorHandlers();

    reportClientError({
      source: 'react-boundary',
      message: 'Boom',
      stack: 'Error: Boom\n    at Page.tsx:10:2',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_URL}/client-logs`);
    expect(options.method).toBe('POST');
    expect(options.keepalive).toBe(true);
    expect(options.credentials).toBe('omit');
    expect(options.headers).toEqual({ 'Content-Type': 'application/json' });

    const body = JSON.parse(String(options.body)) as Record<string, unknown>;
    expect(body).toEqual({
      source: 'react-boundary',
      message: 'Boom',
      stack: 'Error: Boom\n    at Page.tsx:10:2',
      url: window.location.href,
      userAgent: navigator.userAgent,
    });
  });

  it('truncates message and stack to DTO limits', async () => {
    const { installGlobalErrorHandlers, reportClientError } = await import('./clientErrorReporter');
    installGlobalErrorHandlers();

    reportClientError({
      source: 'window-error',
      message: 'm'.repeat(700),
      stack: 's'.repeat(4500),
    });

    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(options.body)) as { message: string; stack: string };
    expect(body.message).toHaveLength(500);
    expect(body.stack).toHaveLength(4000);
  });

  it('deduplicates identical messages', async () => {
    const { installGlobalErrorHandlers, reportClientError } = await import('./clientErrorReporter');
    installGlobalErrorHandlers();

    reportClientError({ source: 'window-error', message: 'Same error' });
    reportClientError({ source: 'unhandled-rejection', message: 'Same error' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('limits total reports to 5 per page load', async () => {
    const { installGlobalErrorHandlers, reportClientError } = await import('./clientErrorReporter');
    installGlobalErrorHandlers();

    for (let i = 1; i <= 7; i += 1) {
      reportClientError({ source: 'window-error', message: `Error #${i}` });
    }

    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it('does not send when DEV is true', async () => {
    vi.stubEnv('DEV', true);
    const { installGlobalErrorHandlers, reportClientError } = await import('./clientErrorReporter');
    installGlobalErrorHandlers();

    reportClientError({ source: 'window-error', message: 'Dev error' });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws in installGlobalErrorHandlers when VITE_API_URL is missing outside DEV', async () => {
    vi.stubEnv('VITE_API_URL', '');
    const { installGlobalErrorHandlers, reportClientError } = await import('./clientErrorReporter');

    expect(() => {
      installGlobalErrorHandlers();
    }).toThrow('VITE_API_URL');

    expect(() => {
      reportClientError({ source: 'window-error', message: 'After missing env' });
    }).not.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
