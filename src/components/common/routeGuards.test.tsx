import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import AdminRoute from './AdminRoute';
import StaffRoute from './StaffRoute';
import KitchenRoute from './KitchenRoute';
import { useAuth } from '../../features/auth/AuthContext';
import type { IAuthContext } from '../../types/auth.type';
import type { AuthUser } from '../../features/auth/types/auth.type';

vi.mock('../../features/auth/AuthContext', () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

const makeUser = (role: string): AuthUser => ({
  id: 'u-1',
  fullName: 'Test User',
  email: 'test@foodhub.vn',
  provider: 'LOCAL',
  role,
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const mockAuthState = (overrides: Partial<IAuthContext>) => {
  mockedUseAuth.mockReturnValue({
    user: null,
    isAuthenticated: false,
    isLoading: false,
    isCheckingAuth: false,
    checkAuth: vi.fn(),
    updateUserProfile: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    requestRegisterOtp: vi.fn(),
    register: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    resendOtp: vi.fn(),
    ...overrides,
  });
};

const LoginProbe = () => {
  const location = useLocation();
  const state = location.state as { from?: { pathname?: string; search?: string } } | null;
  return (
    <div>
      <span>LOGIN_PAGE</span>
      <span data-testid="from-path">
        {state?.from ? `${state.from.pathname}${state.from.search ?? ''}` : 'none'}
      </span>
    </div>
  );
};

describe('Route Guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('ProtectedRoute', () => {
    it('renders loading spinner while checking auth', () => {
      mockAuthState({ isCheckingAuth: true });
      const { container } = render(
        <MemoryRouter initialEntries={['/profile']}>
          <ProtectedRoute>
            <div>SECRET_CONTENT</div>
          </ProtectedRoute>
        </MemoryRouter>,
      );

      expect(screen.queryByText('SECRET_CONTENT')).not.toBeInTheDocument();
      expect(container.querySelector('.animate-spin')).toBeInTheDocument();
    });

    it('redirects unauthenticated users to /login with original location state', () => {
      mockAuthState({ isAuthenticated: false, isCheckingAuth: false });
      render(
        <MemoryRouter initialEntries={['/profile?tab=reservations']}>
          <Routes>
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <div>SECRET_CONTENT</div>
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<LoginProbe />} />
          </Routes>
        </MemoryRouter>,
      );

      expect(screen.getByText('LOGIN_PAGE')).toBeInTheDocument();
      expect(screen.getByTestId('from-path')).toHaveTextContent('/profile?tab=reservations');
    });

    it('renders children when authenticated', () => {
      mockAuthState({ isAuthenticated: true, user: makeUser('USER') });
      render(
        <MemoryRouter initialEntries={['/profile']}>
          <ProtectedRoute>
            <div>SECRET_CONTENT</div>
          </ProtectedRoute>
        </MemoryRouter>,
      );

      expect(screen.getByText('SECRET_CONTENT')).toBeInTheDocument();
    });
  });

  describe('AdminRoute', () => {
    const renderAdmin = () =>
      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <div>ADMIN_PANEL</div>
                </AdminRoute>
              }
            />
            <Route path="/login" element={<div>LOGIN_PAGE</div>} />
            <Route path="/staff" element={<div>STAFF_PORTAL</div>} />
            <Route path="/" element={<div>HOME_PAGE</div>} />
          </Routes>
        </MemoryRouter>,
      );

    it('redirects unauthenticated user to /login', () => {
      mockAuthState({ isAuthenticated: false });
      renderAdmin();
      expect(screen.getByText('LOGIN_PAGE')).toBeInTheDocument();
    });

    it.each([
      { role: 'STAFF', expectedText: 'STAFF_PORTAL', desc: 'redirects STAFF user to /staff' },
      { role: 'USER', expectedText: 'HOME_PAGE', desc: 'redirects USER and KITCHEN roles to /' },
      { role: 'ADMIN', expectedText: 'ADMIN_PANEL', desc: 'renders children for ADMIN role' },
    ])('$desc', ({ role, expectedText }) => {
      mockAuthState({ isAuthenticated: true, user: makeUser(role) });
      renderAdmin();
      expect(screen.getByText(expectedText)).toBeInTheDocument();
    });
  });

  describe('StaffRoute', () => {
    const renderStaff = () =>
      render(
        <MemoryRouter initialEntries={['/staff']}>
          <Routes>
            <Route
              path="/staff"
              element={
                <StaffRoute>
                  <div>STAFF_PANEL</div>
                </StaffRoute>
              }
            />
            <Route path="/login" element={<div>LOGIN_PAGE</div>} />
            <Route path="/admin" element={<div>ADMIN_PORTAL</div>} />
            <Route path="/" element={<div>HOME_PAGE</div>} />
          </Routes>
        </MemoryRouter>,
      );

    it('redirects unauthenticated user to /login', () => {
      mockAuthState({ isAuthenticated: false });
      renderStaff();
      expect(screen.getByText('LOGIN_PAGE')).toBeInTheDocument();
    });

    it.each([
      { role: 'ADMIN', expectedText: 'ADMIN_PORTAL', desc: 'redirects ADMIN user to /admin' },
      { role: 'KITCHEN', expectedText: 'HOME_PAGE', desc: 'redirects non-STAFF user to /' },
      { role: 'STAFF', expectedText: 'STAFF_PANEL', desc: 'renders children for STAFF role' },
    ])('$desc', ({ role, expectedText }) => {
      mockAuthState({ isAuthenticated: true, user: makeUser(role) });
      renderStaff();
      expect(screen.getByText(expectedText)).toBeInTheDocument();
    });
  });

  describe('KitchenRoute', () => {
    const renderKitchen = () =>
      render(
        <MemoryRouter initialEntries={['/kitchen']}>
          <Routes>
            <Route
              path="/kitchen"
              element={
                <KitchenRoute>
                  <div>KITCHEN_PANEL</div>
                </KitchenRoute>
              }
            />
            <Route path="/login" element={<div>LOGIN_PAGE</div>} />
            <Route path="/" element={<div>HOME_PAGE</div>} />
          </Routes>
        </MemoryRouter>,
      );

    it('redirects unauthenticated user to /login', () => {
      mockAuthState({ isAuthenticated: false, user: null });
      renderKitchen();
      expect(screen.getByText('LOGIN_PAGE')).toBeInTheDocument();
    });

    it('redirects USER role to /', () => {
      mockAuthState({ isAuthenticated: true, user: makeUser('USER') });
      renderKitchen();
      expect(screen.getByText('HOME_PAGE')).toBeInTheDocument();
    });

    it.each(['KITCHEN', 'STAFF', 'ADMIN'])('allows %s role to access kitchen', (role) => {
      mockAuthState({ isAuthenticated: true, user: makeUser(role) });
      renderKitchen();
      expect(screen.getByText('KITCHEN_PANEL')).toBeInTheDocument();
    });
  });
});
