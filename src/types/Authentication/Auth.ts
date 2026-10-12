export interface Role {
  id?: number;
  name: string;
}

export interface Permission {
  id?: number;
  name: string;
}

export type RoleType = 'student' | 'school' | 'company' | 'guardian' | 'admin';

/** `profile` dari UserResource; isinya bergantung pada tipe peran. */
export interface UserProfile {
  type: RoleType;
  company_id?: number | null;
  company_name?: string | null;
  position?: string | null;
  // Hanya ada untuk pembimbing sekolah (relasi schoolSupervisor)
  nip?: string | null;
}

export interface User {
  school_id?: number | null;
  role_type?: RoleType | null;
  profile?: UserProfile;
  id: number;
  full_name: string;
  email: string;
  username?: string;
  phone_number?: string;
  avatar?: string;
  roles?: Role[];
  permissions?: Permission[] | string[];
}

export interface LoginPayload {
  login: string;
  password: string;
  remember_me?: boolean;
}

export interface LoginResponseData {
  user: User;
  access_token: string;
  expires_in: number;
}

/** Respons POST v1/auth/refresh (platform web: refresh token dikirim via cookie httpOnly). */
export interface RefreshResponseData {
  access_token: string;
  expires_in: number;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface VerifyOtpPayload {
  email: string;
  token: string;
}

export interface ResetPasswordPayload {
  email: string;
  reset_token: string;
  password: string;
  password_confirmation: string;
}

export interface ChangePasswordPayload {
  current_password: string;
  password: string;
  password_confirmation: string;
}

export interface SocialGoogleAuthPayload {
  id_token: string;
  client_type: 'web' | 'mobile';
  fcm_token?: string;
}
