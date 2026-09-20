import { InternshipPlacement } from "@/types/school/placement";

export interface WeeklyApproval {
  id: number;
  internship_placement_id: number;
  internship_placement: InternshipPlacement;
  week_number: number;
  school_status: "Approved" | "Pending" | "Rejected" | string;
  company_status: "Approved" | "Pending" | "Rejected" | string;
  school_signature_file_id: number | null;
  company_signature_file_id: number | null;
  school_signature?: {
    id: number;
    file_path: string;
    file_name: string;
    file_size?: number | null;
  } | null;
  company_signature?: {
    id: number;
    file_path: string;
    file_name: string;
    file_size?: number | null;
  } | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WeeklyApprovalPayload {
  internship_placement_id: number;
  week_number: number;
  status: "Approved" | "Rejected";
  notes?: string;
}