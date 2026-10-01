import { User } from "@/types/global/user";
import { Major } from "@/types/school/major";
import { FileEntry } from "@/types/system/common";

interface AnnouncementAttachment {
  id?: number;
  file_path?: string;
  file_name?: string;
  original_name?: string;
  file_size?: number;
  file_url?: string;
}

type AnnouncementType = "announcement" | "vacancy";
type AnnouncementTarget = "all_school" | "specific_majors" | string;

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
  announcements: Announcement[];
  unread_notifications_count: number;
}

export interface SchoolDashboardData {
  role: "school" | "admin";
  placements_by_major: { major_name: string; placement_count: number }[];
  overall_attendance_rate: number;
  supervision: { assigned_placements: number } | null;
  attendance_trend?: { day: string; present: number; late: number; absent: number }[];
  recent_activities?: { id: number; user: string; action: string; time: string }[];
  announcements: Announcement[];
  unread_notifications_count: number;
}

export interface StudentDashboardData {
  role: "student";
  student_id: number | null;
  student_name: string;
  today_attendance: {
    schedule_date: string;
    placement_type: string | null;
    geofences: {
      id: number;
      name: string;
      latitude: number;
      longitude: number;
      radius_meter: number;
    }[];
    work_schedule: {
      name: string;
      work_start_time: string;
      work_end_time: string;
      late_after: string | null;
    } | null;
    attendance: {
      id: number;
      proposed_status: string;
      attendance_status: string;
      attendance_location: string;
      check_in_at: string | null;
      check_out_at: string | null;
      is_inside_geofence: boolean;
      is_mock_location: boolean;
      distance_meter: number | null;
      check_in_notes: string | null;
      check_out_notes: string | null;
      notes: string | null;
    } | null;
  } | null;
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
  announcements: Announcement[];
  unread_notifications_count: number;
}

export interface GuardianStudentDashboardData extends Omit<StudentDashboardData, "role"> {
  role: "guardian";
}

export interface GuardianDashboardData {
  role: "guardian";
  students: GuardianStudentDashboardData[];
  today_attendance: null;
  announcements: Announcement[];
  unread_notifications_count: number;
}

export type DashboardData = CompanyDashboardData | SchoolDashboardData | StudentDashboardData | GuardianDashboardData;

export interface ExportResponse {
  id: number;
  user_id: number;
  type: string;
  status: "pending" | "processing" | "completed" | "failed";
  download_url: string | null;
  download_stream_url: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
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
