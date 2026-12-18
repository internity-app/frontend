export interface Role {
  id?: number;
  name: string;
}

export interface Permission {
  id?: number;
  name: string;
}

export type RoleType = 'student' | 'school' | 'company' | 'guardian' | 'admin';

export interface UserProfile {
  type: RoleType;
  nis?: string | null;
  birth_place?: string | null;
  birth_date?: string | null;
  company_id?: number | null;
  company_name?: string | null;
  position?: string | null;
  nip?: string | null;
  major_id?: number | null;
  head_of_major_ids?: number[];
}

export type AppLocale = 'id' | 'en';

export interface SignatureFile {
  id: number;
  file_path: string;
  file_name: string;
  file_size: number;
}

export interface UpdateProfilePayload {
  phone_number?: string;
  locale?: AppLocale;
  birth_place?: string | null;
  birth_date?: string | null;
  /** `null` removes the current photo. */
  avatar?: File | null;
}

export type SocialProvider = 'google';

export interface SocialIdentity {
  id: number;
  provider: SocialProvider;
  email: string;
}

export interface User {
  social_identities?: SocialIdentity[];
  must_change_password?: boolean;
  locale?: AppLocale | null;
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

export interface LinkGoogleAccountPayload {
  id_token: string;
}
