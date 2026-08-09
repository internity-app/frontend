import { Student } from "./student";
import { InternshipPlacement } from "./placement";

export interface Attendance {
  id: number;
  student_id: number;
  student?: Student;
  internship_placement_id: number;
  internshipPlacement?: InternshipPlacement;
  internship_placement?: InternshipPlacement;
  check_in_at?: string;
  check_out_at?: string;
  attendance_status: "Present" | "Late" | "Leave" | "Absent";
  verification_status: "Pending" | "Approved" | "Rejected";
  attendance_location?: string;
  is_overtime: boolean;
  notes?: string;
  student_name?: string;
}

export type AttendanceRecord = Attendance;

export interface DailyReport {
  id: number;
  internship_placement_id: number;
  internshipPlacement?: InternshipPlacement;
  internship_placement?: InternshipPlacement;
  student?: { full_name?: string; student_number?: string; user?: { full_name?: string; username?: string } };
  report_date: string;
  work_description: string;
  tools?: string;
  skill_learned?: string;
  skills?: string;
  obstacles?: string;
  solutions?: string;
  report_status: "Pending" | "Approved" | "Rejected" | "Revision" | "Submitted" | string;
  status?: string;
  feedback?: string;
}

export interface Leave {
  id: number;
  internship_placement_id: number;
  leave_type: "FullDay" | "HalfDay";
  reason: string;
  start_date: string;
  end_date: string;
  status: "Pending" | "Approved" | "Rejected";
  attachment_file_id?: number | null;
}

export interface WeeklyApproval {
  id: number;
  internship_placement_id: number;
  placement?: InternshipPlacement;
  internship_placement?: InternshipPlacement;
  week_number: number;
  school_status: string;
  company_status: string;
  created_at?: string;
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
