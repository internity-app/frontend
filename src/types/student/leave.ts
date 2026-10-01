import { InternshipPlacement } from "@/types/school/placement";
import { VerificationStatus } from "@/types/student/attendance";

export interface Leave {
  id: number;
  internship_placement_id: number;
  internship_placement?: InternshipPlacement;
  created_by: number;
  leave_type: "Sick" | "Permission" | "Dispensation" | string;
  reason: string;
  start_date: string;
  end_date: string;
  start_time?: string | null;
  end_time?: string | null;
  school_approval_status: VerificationStatus;
  company_approval_status: VerificationStatus;
  attachment?: {
    id: number;
    file_path: string;
    file_name: string;
    file_size?: number | null;
  } | null;
  school_verified_by?: number | null;
  school_verified_at?: string | null;
  company_verified_by?: number | null;
  company_verified_at?: string | null;
  created_at?: string;
  updated_at?: string;
}


