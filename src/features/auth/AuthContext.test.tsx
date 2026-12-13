import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import * as authService from './services/auth.service';
import * as userService from '../user/services/user.service';
import type { AuthUser } from './types/auth.type';

vi.mock('./services/auth.service', () => ({
  login: vi.fn(),
  logout: vi.fn(),
  requestRegisterOtp: vi.fn(),
  register: vi.fn(),
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
  resendOtp: vi.fn(),
}));

vi.mock('../user/services/user.service', () => ({
  getMe: vi.fn(),
  updateProfile: vi.fn(),
}));

const mockedGetMe = vi.mocked(userService.getMe);
const mockedLogin = vi.mocked(authService.login);
const mockedLogout = vi.mocked(authService.logout);

const sampleUser: AuthUser = {
  id: 'u-1',
  fullName: 'Nguyen Van A',
  email: 'a@foodhub.vn',
  provider: 'LOCAL',
  role: 'USER',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const AuthConsumer = () => {
  const { user, isAuthenticated, isCheckingAuth, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="checking">{String(isCheckingAuth)}</span>
      <span data-testid="authed">{String(isAuthenticated)}</span>
      <span data-testid="user-email">{user?.email ?? 'none'}</span>
      <button type="button" onClick={() => login({ email: 'a@foodhub.vn', password: '123' })}>
        do-login
      </button>
      <button type="button" onClick={() => logout()}>
        do-logout
      </button>
    </div>
  );
};

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('throws when useAuth is called outside AuthProvider', () => {
    const BadConsumer = () => {
      useAuth();
      return null;
    };
    expect(() => render(<BadConsumer />)).toThrow('useAuth must be used within AuthProvider');
  });

  it('hydrates authenticated user from getMe on mount', async () => {
    mockedGetMe.mockResolvedValue({
      success: true,
      message: 'OK',
      data: sampleUser,
    });

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('checking')).toHaveTextContent('false');
    });
    expect(screen.getByTestId('authed')).toHaveTextContent('true');
    expect(screen.getByTestId('user-email')).toHaveTextContent('a@foodhub.vn');
  });

  it('sets user to null when getMe rejects', async () => {
    mockedGetMe.mockRejectedValue(new Error('401 Unauthorized'));

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('checking')).toHaveTextContent('false');
    });
    expect(screen.getByTestId('authed')).toHaveTextContent('false');
    expect(screen.getByTestId('user-email')).toHaveTextContent('none');
  });

  it('updates user on login and clears user on logout and auth:unauthorized event', async () => {
    mockedGetMe.mockResolvedValue({
      success: false,
      message: 'Unauthenticated',
      data: null as unknown as AuthUser,
    });
    mockedLogin.mockResolvedValue({
      success: true,
      message: 'Logged in',
      data: { accessToken: 't', refreshToken: 'r', user: sampleUser },
    });
    mockedLogout.mockResolvedValue({
      success: true,
      message: 'Logged out',
      data: null,
    });

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('checking')).toHaveTextContent('false');
    });

    await act(async () => {
      screen.getByText('do-login').click();
    });
    expect(screen.getByTestId('authed')).toHaveTextContent('true');
    expect(screen.getByTestId('user-email')).toHaveTextContent('a@foodhub.vn');

    act(() => {
      window.dispatchEvent(new Event('auth:unauthorized'));
    });
    expect(screen.getByTestId('authed')).toHaveTextContent('false');

    await act(async () => {
      screen.getByText('do-login').click();
    });
    expect(screen.getByTestId('authed')).toHaveTextContent('true');

    await act(async () => {
      screen.getByText('do-logout').click();
    });
    expect(screen.getByTestId('authed')).toHaveTextContent('false');
  });
});
