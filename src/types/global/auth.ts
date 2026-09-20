import { User } from "@/types/global/user";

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
  current_password: string;
  password: string;
  password_confirmation: string;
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

