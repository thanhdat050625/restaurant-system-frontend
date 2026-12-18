import type {
  AuthResult,
  AuthUser,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  RequestRegisterOtpRequest,
  ResendOtpRequest,
  ResetPasswordRequest,
} from '../features/auth/types/auth.type';
import type { UpdateUserProfileRequest } from '../features/user/types/user-profile.type';
import type { ApiResponse } from './api-response.type';

export interface IAuthContext {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isCheckingAuth: boolean;
  checkAuth: () => Promise<void>;
  updateUserProfile: (data: UpdateUserProfileRequest) => Promise<ApiResponse<AuthUser>>;
  login: (data: LoginRequest) => Promise<ApiResponse<AuthResult>>;
  logout: () => Promise<ApiResponse<unknown>>;
  requestRegisterOtp: (data: RequestRegisterOtpRequest) => Promise<ApiResponse<unknown>>;
  register: (data: RegisterRequest) => Promise<ApiResponse<AuthResult>>;
  forgotPassword: (data: ForgotPasswordRequest) => Promise<ApiResponse<unknown>>;
  resetPassword: (data: ResetPasswordRequest) => Promise<ApiResponse<unknown>>;
  resendOtp: (data: ResendOtpRequest) => Promise<ApiResponse<unknown>>;
}
