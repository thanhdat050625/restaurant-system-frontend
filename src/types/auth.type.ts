import { AuthUser } from '../features/auth/types/auth.type';
import { UpdateUserProfileRequest } from '../features/user/types/user-profile.type';
import { ApiResponse } from './api-response.type';

export interface IAuthContext {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isCheckingAuth: boolean;
  checkAuth: () => Promise<void>;
  updateUserProfile: (data: UpdateUserProfileRequest) => Promise<ApiResponse<AuthUser>>;
  login: (data: any) => Promise<any>;
  logout: () => Promise<any>;
  requestRegisterOtp: (data: any) => Promise<any>;
  register: (data: any) => Promise<any>;
  forgotPassword: (data: any) => Promise<any>;
  resetPassword: (data: any) => Promise<any>;
  resendOtp: (data: any) => Promise<any>;
}
