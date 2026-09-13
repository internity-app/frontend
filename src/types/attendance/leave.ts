import { InternshipPlacement } from "../placement/placement";
import { VerificationStatus } from "./attendance";

export interface Leave {
  id: number;
  internship_placement_id: number;
  internship_placement?: InternshipPlacement;
  student_name?: string;
  leave_type: "Sick" | "Permission" | "Dispensation" | string;
  reason: string;
  start_date: string;
  end_date: string;
  start_time?: string | null;
  end_time?: string | null;
  school_approval_status: VerificationStatus;
  company_approval_status: VerificationStatus;
  attachment_file_id?: number | null;
  attachment_file_path?: string | null;
  attachment_url?: string | null;
  attachment?: {
    id: number;
    file_path: string;
    file_name: string;
    file_size?: number | null;
  } | null;
  school_verified_by?: number | null;
  school_verified_by_user?: {
    id: number;
    full_name: string;
  } | null;
  school_verified_at?: string | null;
  company_verified_by?: number | null;
  company_verified_by_user?: {
    id: number;
    full_name: string;
  } | null;
  company_verified_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface LeavePayload {
  internship_placement_id?: number;
  leave_type: string;
  reason: string;
  start_date: string;
  end_date: string;
  start_time?: string;
  end_time?: string;
  attachment?: File;
}

export interface VerifyLeavePayload {
  id?: number | string;
  status: VerificationStatus;
}