import { User } from "./user";

export interface UpdateProfilePayload {
  username?: string;
  full_name?: string;
  email?: string;
  phone_number?: string | null;
  password?: string;
  password_confirmation?: string;
  avatar?: string | null;
  locale?: "id" | "en";
}

export interface ChangePasswordPayload {
  old_password?: string;
  new_password?: string;
  password_confirmation?: string;
}

export interface LoginPayload {
  login: string;
  password: string;
  remember_me?: boolean;
}

export interface LoginResponse {
  token?: string;
  user?: User;
  message?: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  email: string;
  token: string;
  password: string;
  password_confirmation: string;
}