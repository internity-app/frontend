import { InternshipPlacement } from "./placement";

export interface Attendance {
  id: number;
  internship_placement_id: number;
  internship_placement?: InternshipPlacement;
  student_schedule_id?: number | null;
  check_in_at?: string | null;
  check_out_at?: string | null;
  attendance_status: "Present" | "Late" | "Leave" | "Absent" | string;
  proposed_status?: string | null;
  attendance_location?: string | null;
  verification_status: VerificationStatus | string;
  is_mock_location?: boolean;
  check_in_latitude?: string | null;
  check_in_longitude?: string | null;
  check_out_latitude?: string | null;
  check_out_longitude?: string | null;
  check_in_file_id?: number | null;
  check_out_file_id?: number | null;
  geofence_id?: number | null;
  distance_meter?: number | null;
  is_inside_geofence?: boolean | null;
  is_overtime: boolean;
  notes?: string | null;
  created_at?: string;
}

export type AttendanceRecord = Attendance;

export interface DailyReport {
  id: number;
  internship_placement_id: number;
  student_name: string | null;
  nis: string | null;
  class_name: string | null;
  major_name: string | null;
  company_name: string | null;
  school_supervisor_name: string | null;
  report_date: string;
  start_time: string | null;
  end_time: string | null;
  work_description: string;
  tools: string | null;
  skills: string | null;
  obstacles: string | null;
  solutions: string | null;
  report_status: "Approved" | "Revision" | "Rejected" | "Submitted" | "Pending" | string;
  verified_by: number | null;
  verified_at: string | null;
  verifier: {
    id: number;
    full_name: string;
  } | null;
  feedback: string | null;
  attachments: {
    id: number;
    file_path: string;
    file_name: string;
    file_size: number;
  }[];
  created_at: string;
  updated_at: string;
}

export type VerificationStatus = "Pending" | "Approved" | "Rejected";
export type LeaveType = "Sick" | "Permission" | "Dispensation";

export interface Leave {
  id: number;
  internship_placement_id: number;
  internship_placement?: InternshipPlacement;
  student_name?: string;
  leave_type: LeaveType | string;
  reason: string;
  start_date: string;
  end_date: string;
  start_time?: string | null;
  end_time?: string | null;
  school_approval_status: VerificationStatus;
  company_approval_status: VerificationStatus;
  attachment_file_id?: number | null;
  attachment_url?: string | null;
  attachment?: {
    id: number;
    file_path: string;
    file_name: string;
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

export interface WeeklyApproval {
  id: number;
  internship_placement_id: number;
  internship_placement: InternshipPlacement;
  week_number: number;
  school_status: "Approved" | "Pending" | "Rejected" | string;
  company_status: "Approved" | "Pending" | "Rejected" | string;
  school_signature_file_id: number | null;
  company_signature_file_id: number | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AttendanceReport {
  id: number;
  student_id: number;
  student_name: string;
  nis: string | null;
  class_name: string;
  major_name: string;
  company_name: string;
  school_supervisor_name: string | null;
  attendance_summary: {
    present: number;
    late: number;
    compensation: number;
    sick: number;
    permission: number;
    dispensation: number;
    alfa: number;
  };
}

export interface JournalReport {
  id: number;
  internship_placement_id: number;
  student_name: string | null;
  nis: string | null;
  class_name: string | null;
  major_name: string | null;
  company_name: string | null;
  school_supervisor_name: string | null;
  report_date: string;
  start_time: string | null;
  end_time: string | null;
  work_description: string;
  tools: string | null;
  skills: string | null;
  obstacles: string | null;
  solutions: string | null;
  report_status: string;
  verified_by: number | null;
  verified_at: string | null;
  verifier: {
    id: number;
    full_name: string;
  } | null;
  feedback: string | null;
  attachments: {
    id: number;
    file_path: string;
    file_name: string;
    file_size: number;
  }[];
  created_at: string;
  updated_at: string;
}

export interface TodayAttendanceResponse {
  schedule_date: string;
  placement_type: string;
  geofences: {
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    radius_meter: number;
  }[];
  work_schedule: {
    name: string;
    check_in_start: string;
    check_in_end: string;
    check_out_start: string;
    check_out_end: string;
    late_after: string;
  } | null;
  attendance: AttendanceRecord | null;
}
