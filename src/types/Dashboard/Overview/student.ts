import type { DashboardBase } from './common';

export interface StudentPlacement {
  id: number;
  placement_type: string;
  school_name: string | null;
  company_name: string | null;
  branch_name: string | null;
  start_date: string;
  end_date: string;
  attendance_summary?: AttendanceSummary | null;
  journal_summary?: JournalSummary | null;
  today_attendance?: TodayAttendance | null;
}

export interface AttendanceSummary {
  present: number;
  late: number;
  compensation: number;
  sick: number;
  permission: number;
  alfa: number;
}

export interface JournalSummary {
  total_submitted: number;
  approved: number;
  pending: number;
  revision: number;
  rejected: number;
}

export interface TodayWorkSchedule {
  name: string;
  work_start_time: string;
  work_end_time: string;
  late_after: string;
}

export interface TodayAttendance {
  schedule_date: string;
  placement_type: string | null;
  work_schedule: TodayWorkSchedule | null;
  attendance: { attendance_status: string; check_in_at: string | null; check_out_at: string | null } | null;
}

export interface StudentSnapshot {
  student_id: number | null;
  student_name: string | null;
  placement: StudentPlacement | null;
  latest_placement?: StudentPlacement | null;
  active_placements?: StudentPlacement[];
  attendance_summary: AttendanceSummary | null;
  journal_summary: JournalSummary | null;
  today_attendance: TodayAttendance | null;
}

export interface StudentDashboardData extends DashboardBase<'student'>, StudentSnapshot {}
