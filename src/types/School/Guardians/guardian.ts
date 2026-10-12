export interface Guardian {
  id: number;
  user_id: number;
  relationship: string | null;
  address: string | null;
  full_name: string | null;
  username: string | null;
  email: string | null;
  phone_number: string | null;
  is_active: boolean;
  students_count: number;
  created_at: string | null;
}

export interface GuardianFilters {
  page?: number;
  per_page?: number;
  search?: string;
}

/** Payload create: username, full_name, email, password wajib. */
export interface GuardianPayload {
  username: string;
  full_name: string;
  email: string;
  phone_number?: string | null;
  password?: string;
  relationship?: string | null;
  address?: string | null;
}

/** Payload update: seluruh field opsional di backend (UpdateGuardianRequest). */
export type UpdateGuardianPayload = Partial<GuardianPayload> & { is_active?: boolean };

/** Batas wali per siswa (StudentPairingServiceInterface::MAX_GUARDIANS_PER_STUDENT). */
export const MAX_GUARDIANS_PER_STUDENT = 5;

/** Siswa yang terhubung ke wali (StudentResource). */
export interface GuardianStudent {
  id: number;
  student_number: string;
  full_name: string | null;
  email: string | null;
  status: string | null;
  class: {
    id: number;
    name: string;
    level: number;
    major: { id: number; name: string } | null;
  } | null;
}

export interface AttachGuardianStudentsPayload {
  student_ids: number[];
}

/** Respons GET classes/{classId}/student-pairing-statuses. */
export interface PairingGuardian {
  guardian_id: number;
  full_name: string | null;
  email: string | null;
  phone_number: string | null;
  verified_at: string | null;
}

export interface ClassPairingStatus {
  student_id: number;
  nisn: string;
  student_name: string | null;
  is_linked: boolean;
  guardians: PairingGuardian[];
}

export interface PairingShareUrlPayload {
  target_phone?: string | null;
}

export interface PairingShareUrlResult {
  pairing_url: string;
  short_code: string;
  whatsapp_url: string;
}
