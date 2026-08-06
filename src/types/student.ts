import { User } from "./auth";
import { ClassItem, Major } from "./school";

export interface StudentGuardian {
  id: number;
  user_id: number;
  full_name?: string;
  phone_number?: string;
  relationship?: string;
  address?: string;
  user?: User;
}

export interface Student {
  id: number;
  user_id: number;
  student_number: string; // NIS / NISN
  nis?: string;
  class_id?: number;
  guardian_id?: number | null;
  status?: "Active" | "Graduated" | "Transferred" | "Dropped" | string;
  created_at?: string;
  updated_at?: string;

  // Flattened/legacy field fallbacks for compatibility
  username?: string;
  full_name?: string;
  email?: string;
  phone_number?: string;
  major?: Major;

  // Relations
  user?: User;
  class?: ClassItem | { id: number; name: string; major?: Major };
  guardian?: StudentGuardian;
}

export interface CreateStudentPayload {
  username: string;
  full_name: string;
  email: string;
  phone_number?: string;
  password?: string;
  class_id: number;
  student_number: string;
  guardian_id?: number | null;
  status?: string;
}

export interface UpdateStudentPayload {
  username?: string;
  full_name?: string;
  email?: string;
  phone_number?: string;
  password?: string;
  gender?: "L" | "P" | string;
  class_id?: number;
  student_number?: string;
  guardian_id?: number | null;
  status?: string;
}

export interface ImportBatchItem {
  id: number;
  batch_id?: string;
  filename: string;
  total_rows: number;
  processed_rows: number;
  successful_rows: number;
  failed_rows: number;
  status: "pending" | "processing" | "completed" | "failed" | string;
  error_log?: Array<Record<string, unknown>> | string | null;
  created_at?: string;
  updated_at?: string;
}
