export interface Student {
  id: number;
  user_id: number;
  student_number: string;
  status: StudentStatus | null;
  full_name: string | null;
  username: string | null;
  email: string | null;
  phone_number: string | null;
  is_active: boolean;
  class: {
    id: number;
    name: string;
    level: number;
    major: { id: number; name: string } | null;
  } | null;
  guardian: {
    id: number;
    full_name: string | null;
    relationship: string | null;
  } | null;
  created_at: string | null;
}

export type StudentStatus = 'Active' | 'Alumni' | 'Inactive';

export const STUDENT_STATUS_OPTIONS: StudentStatus[] = ['Active', 'Alumni', 'Inactive'];

export const STUDENT_STATUS_LABELS: Record<StudentStatus, string> = {
  Active: 'Aktif',
  Alumni: 'Alumni',
  Inactive: 'Tidak Aktif'
};

export interface StudentFilters {
  page?: number;
  per_page?: number;
  search?: string;
  class_id?: number;
  major_id?: number;
  status?: StudentStatus;
}

/** Payload create: username, full_name, email, password, class_id, student_number wajib. */
export interface StudentPayload {
  username: string;
  full_name: string;
  email: string;
  phone_number?: string | null;
  password?: string;
  class_id: number;
  guardian_id?: number | null;
  student_number: string;
  status?: StudentStatus | null;
}

/** Payload update: seluruh field opsional di backend. */
export type UpdateStudentPayload = Partial<StudentPayload>;
