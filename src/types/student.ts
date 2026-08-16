import { User } from "./user";
import { ClassItem } from "./school";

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
  student_number: string;
  nis?: string;
  class_id?: number;
  guardian_id?: number | null;
  status?: "Active" | "Graduated" | "Transferred" | "Dropped" | string;
  created_at?: string;
  updated_at?: string;

  // Root fields from API
  username: string;
  full_name: string;
  email: string;
  phone_number?: string | null;
  is_active?: boolean;

  // Relations
  class?: ClassItem;
  guardian?: StudentGuardian | null;
  user?: User;
  major_id?: number | null;
}

export interface StudentPayload {
  username?: string;
  full_name?: string;
  email?: string;
  phone_number?: string;
  password?: string;
  class_id?: number;
  student_number?: string;
  guardian_id?: number | null;
  status?: string;
  gender?: "L" | "P" | string;
}

export interface ImportErrorLog {
  row: number;
  error: string;
}

export interface ImportBatchItem {
  id: number;
  user_id: number;
  type: string;
  status: "pending" | "processing" | "completed" | "failed" | string;
  total_rows: number;
  processed_rows: number;
  success_count: number;
  failed_count: number;
  error_logs: Array<ImportErrorLog>;
  file_path: string | null;
  completed_at: string | null;
  created_at: string;
}
