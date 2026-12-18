export type ClientLogSource = 'react-boundary' | 'window-error' | 'unhandled-rejection';

export interface ClientErrorInput {
  source: ClientLogSource;
  message: string;
  stack?: string;
}

interface ClientErrorPayload {
  source: ClientLogSource;
  message: string;
  stack?: string;
  url: string;
  userAgent: string;
}

const MAX_REPORTS_PER_PAGE = 5;
const MAX_MESSAGE_LENGTH = 500;
const MAX_STACK_LENGTH = 4000;
const MAX_URL_LENGTH = 500;
const MAX_USER_AGENT_LENGTH = 300;

let sentCount = 0;
let handlersInstalled = false;
let configuredApiBaseUrl: string | null = null;
const sentMessages = new Set<string>();

function truncate(value: string, maxLength: number): string {
  return value.length > maxLength ? value.slice(0, maxLength) : value;
}

export function reportClientError(input: ClientErrorInput): void {
  if (import.meta.env.DEV || configuredApiBaseUrl === null) {
    return;
  }

  if (sentCount >= MAX_REPORTS_PER_PAGE) {
    return;
  }

  const message = truncate(input.message, MAX_MESSAGE_LENGTH);
  if (sentMessages.has(message)) {
    return;
  }

  sentCount += 1;
  sentMessages.add(message);

  const payload: ClientErrorPayload = {
    source: input.source,
    message,
    url: truncate(window.location.href, MAX_URL_LENGTH),
    userAgent: truncate(navigator.userAgent, MAX_USER_AGENT_LENGTH),
  };

  if (typeof input.stack === 'string' && input.stack.length > 0) {
    payload.stack = truncate(input.stack, MAX_STACK_LENGTH);
  }

  // Dùng fetch với credentials 'omit' vì endpoint public và cần tránh interceptor 401/refresh
  // Bỏ qua lỗi khi gửi log để tránh tạo vòng lặp báo lỗi mới
  void fetch(`${configuredApiBaseUrl}/client-logs`, {
    method: 'POST',
    keepalive: true,
    credentials: 'omit',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

function handleWindowError(event: ErrorEvent): void {
  let message = event.message;
  let stack: string | undefined;

  if (event.error instanceof Error) {
    if (message.length === 0) {
      message = event.error.message;
    }
    stack = event.error.stack;
  }

  if (message.length === 0) {
    message = 'Lỗi JavaScript không có thông điệp.';
  }

  reportClientError({
    source: 'window-error',
    message,
    stack,
  });
}

function handleUnhandledRejection(event: PromiseRejectionEvent): void {
  let message: string;
  let stack: string | undefined;

  if (event.reason instanceof Error) {
    message = event.reason.message.length > 0
      ? event.reason.message
      : 'Promise bị từ chối không có thông điệp.';
    stack = event.reason.stack;
  } else {
    message = String(event.reason);
  }

  reportClientError({
    source: 'unhandled-rejection',
    message,
    stack,
  });
}

export function installGlobalErrorHandlers(): void {
  if (handlersInstalled) {
    return;
  }

  if (!import.meta.env.DEV) {
    const apiBaseUrl = import.meta.env.VITE_API_URL;
    if (typeof apiBaseUrl !== 'string' || apiBaseUrl.trim().length === 0) {
      throw new Error('Thiếu biến môi trường VITE_API_URL.');
    }
    configuredApiBaseUrl = apiBaseUrl;
  }

  handlersInstalled = true;
  window.addEventListener('error', handleWindowError);
  window.addEventListener('unhandledrejection', handleUnhandledRejection);
}
