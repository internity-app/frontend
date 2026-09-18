import { User } from "../auth/user";
import { Major } from "../school/major";
import { FileEntry } from "./common";

export interface AnnouncementAttachment {
  id?: number;
  file_path?: string;
  file_name?: string;
  original_name?: string;
  file_size?: number;
  file_url?: string;
}

export type AnnouncementType = "announcement" | "vacancy";
export type AnnouncementTarget = "all_school" | "specific_majors" | string;

export interface Announcement {
  id: number;
  title: string;
  content: string;
  type: AnnouncementType;
  target_type?: AnnouncementTarget;
  is_active?: boolean;
  published_at?: string;
  expires_at?: string | null;
  created_at?: string;
  updated_at?: string;
  created_by?: number;
  creator?: User | {
    id: number;
    full_name: string;
    email: string;
    avatar?: string | null;
    role_name?: string | null;
    role_types?: string[];
  } | null;
  author?: User | null;
  target_major?: Major | null;
  majors?: Major[];
  attachments?: FileEntry[];
  attachment?: AnnouncementAttachment | FileEntry | string | null;
}

export interface CompanyDashboardData {
  role: "company";
  active_students_count: number;
  pending_verification: {
    journals: number;
    attendances: number;
    leaves: number;
  };
  attendance_trend?: { day: string; present: number; late: number; absent: number }[];
  recent_activities?: { id: number; user: string; action: string; time: string }[];
}

export interface SchoolDashboardData {
  role: "school" | "admin" | "system";
  placements_by_major: { major_id?: number; major_name: string; placement_count: number; count?: number }[];
  overall_attendance_rate: number;
  supervision: { assigned_placements: number } | null;
  attendance_trend?: { day: string; present: number; late: number; absent: number }[];
  recent_activities?: { id: number; user: string; action: string; time: string }[];
}

export interface StudentDashboardData {
  role: "student" | "guardian";
  student_name: string;
  placement: {
    id: number;
    placement_type?: string;
    school_name?: string;
    company_name: string;
    branch_name: string;
    start_date: string;
    end_date: string;
  } | null;
  attendance_summary: {
    present: number;
    late: number;
    compensation: number;
    sick: number;
    permission: number;
    dispensation: number;
    alfa: number;
  } | null;
  journal_summary: {
    total_submitted: number;
    approved: number;
    pending: number;
    revision: number;
    rejected: number;
  } | null;
}

export interface GuardianDashboardData {
  role: "guardian";
  students: StudentDashboardData[];
}

export type DashboardData = CompanyDashboardData | SchoolDashboardData | StudentDashboardData | GuardianDashboardData;

export interface ExportBatch {
  id: number;
  user_id?: number;
  type?: string;
  status: "pending" | "processing" | "completed" | "failed";
  file_name?: string | null;
  file_path?: string | null;
  download_url: string | null;
  error_message?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ExportResponse {
  data?: ExportBatch;
  message?: string;
  id?: number;
  status?: string;
  file_name?: string | null;
  file_path?: string | null;
  download_url?: string;
  error_message?: string;
}

export interface TrashedFile {
  id: number;
  original_name: string;
  file_path: string;
  file_size?: number;
  mime_type?: string;
  category?: string;
  document_type?: string;
  uploader?: {
    id: number;
    full_name: string;
  } | null;
  deleted_at?: string;
  days_remaining?: number;
  auto_purge_at?: string;
}

