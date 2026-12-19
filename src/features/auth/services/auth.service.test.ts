import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '../../../services/api';
import {
  requestRegisterOtp,
  register,
  login,
  forgotPassword,
  resetPassword,
  resendOtp,
  logout,
} from './auth.service';

vi.mock('../../../services/api', () => ({
  default: {
    post: vi.fn(),
  },
}));

describe('features/auth/services/auth.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiClient.post).mockResolvedValue({ success: true, data: {} });
  });

  it('calls expected auth endpoints with payloads', async () => {
    await requestRegisterOtp({ email: 'a@test.vn' });
    expect(apiClient.post).toHaveBeenCalledWith('/auth/register/request-otp', { email: 'a@test.vn' });

    await register({
      fullName: 'Test User',
      email: 'a@test.vn',
      phone: '0901234567',
      password: 'secret',
      confirmPassword: 'secret',
      otp: '123456',
    });
    expect(apiClient.post).toHaveBeenCalledWith(
      '/auth/register',
      expect.objectContaining({ email: 'a@test.vn', otp: '123456' }),
    );

    await login({ email: 'a@test.vn', password: 'secret' });
    expect(apiClient.post).toHaveBeenCalledWith('/auth/login', {
      email: 'a@test.vn',
      password: 'secret',
    });

    await forgotPassword({ email: 'a@test.vn' });
    expect(apiClient.post).toHaveBeenCalledWith('/auth/forgot-password', { email: 'a@test.vn' });

    await resetPassword({ email: 'a@test.vn', otp: '123456', newPassword: 'new' });
    expect(apiClient.post).toHaveBeenCalledWith('/auth/reset-password', {
      email: 'a@test.vn',
      otp: '123456',
      newPassword: 'new',
    });

    await resendOtp({ email: 'a@test.vn' });
    expect(apiClient.post).toHaveBeenCalledWith('/auth/resend-otp', { email: 'a@test.vn' });

    await logout();
    expect(apiClient.post).toHaveBeenCalledWith('/auth/logout');
  });
});
