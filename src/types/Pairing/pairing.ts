import type { User } from '@/types/Authentication/Auth';

export interface PairingPreview {
  student_name: string;
  class_name: string | null;
  school_name: string | null;
  is_valid: boolean;
}

export interface ClaimPairingPayload {
  code: string;
}

export interface ClaimPairingResult {
  student_id: number;
  student_name: string;
  class_name: string | null;
  school_name: string | null;
  verified_at: string;
}

/**
 * Daftar dengan email + kata sandi + nama, atau dengan Google (`id_token`).
 * `pairing_code` diambil backend dari URL, tidak perlu dikirim.
 */
export interface RegisterGuardianPayload {
  email?: string;
  password?: string;
  full_name?: string;
  phone_number?: string | null;
  relationship?: string | null;
  id_token?: string;
  client_type?: 'web' | 'mobile';
}

export interface RegisterGuardianResult {
  user: User;
  access_token: string;
  expires_in: number;
  paired_student: ClaimPairingResult;
}
