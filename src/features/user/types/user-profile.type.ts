export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export type UserRole = 'USER' | 'STAFF' | 'KITCHEN' | 'ADMIN';

export interface UserBranchInfo {
  id: string;
  name: string;
  address?: string;
  status?: string;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  provider: 'LOCAL' | 'GOOGLE' | string;
  providerId?: string | null;
  phone: string | null;
  gender: Gender | null;
  avatar: string | null;
  role: UserRole;
  isActive: boolean;
  branchId?: string | null;
  branch?: UserBranchInfo | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateUserProfileRequest {
  fullName?: string;
  phone?: string;
  avatar?: string | null;
  gender?: Gender;
}