import type { DashboardBase } from './common';

export interface StudentPlacement {
  id: number;
  placement_type: string;
  school_name: string | null;
  company_name: string | null;
  branch_name: string | null;
  start_date: string;
  end_date: string;
  /** Hanya dikirim untuk `active_placements` pada dashboard orang tua. */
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
  attendance: { attendance_status: string } | null;
}

/**
 * Data satu siswa. Dipakai langsung oleh peran `student` dan sebagai isi `students` pada peran `guardian`.
 * `latest_placement` dan `active_placements` tidak dikirim bila akun siswa belum punya data siswa.
 */
export interface StudentSnapshot {
  student_id: number | null;
  student_name: string | null;
  placement: StudentPlacement | null;
  /**
   * Penempatan aktif bila ada, jika tidak penempatan terakhir (asal ringkasan presensi dan jurnal).
   */
  latest_placement?: StudentPlacement | null;
  active_placements?: StudentPlacement[];
  attendance_summary: AttendanceSummary | null;
  journal_summary: JournalSummary | null;
  today_attendance: TodayAttendance | null;
}

export interface StudentDashboardData extends DashboardBase<'student'>, StudentSnapshot {}
