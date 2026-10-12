export type OverrideSource = 'branch' | 'student';
export type OverrideType = 'Holiday' | 'Workday';

/** Mengikuti WorkScheduleResource (dipakai di kalender maupun opsi jadwal kerja). */
export interface StudentScheduleWorkSchedule {
  id: number;
  company_branch_id: number | null;
  company_branch?: { id: number; name: string } | null;
  name: string;
  work_start_time: string | null;
  work_end_time: string | null;
  late_after: string | null;
  is_active: boolean;
}

export interface StudentScheduleLeaveInfo {
  leave_type: string;
  reason: string | null;
  is_full_day: boolean;
}

/** Satu hari pada StudentScheduleService::buildDailyScheduleItem. */
export interface StudentScheduleDay {
  date: string;
  day: string;
  is_working_day: boolean;
  override_source: OverrideSource | null;
  override_type: OverrideType | null;
  work_schedule: StudentScheduleWorkSchedule | null;
  notes: string | null;
  leave_info: StudentScheduleLeaveInfo | null;
}

export interface MonthlyStudentSchedule {
  placement_id: number;
  year: number;
  month: number;
  total_working_days: number;
  days: StudentScheduleDay[];
}

export interface MonthlyScheduleParams {
  placement_id: number;
  year: number;
  month: number;
}

export interface PlacementOptionFilters {
  search?: string;
  internship_period_id?: number;
  company_id?: number;
  page?: number;
  per_page?: number;
}

/** Ringkasan PlacementResource yang dipakai untuk memilih/menampilkan siswa. */
export interface SchedulePlacement {
  id: number;
  status: string;
  start_date: string | null;
  end_date: string | null;
  default_work_schedule_id: number | null;
  internship_period: { id: number; name: string } | null;
  student: {
    id: number;
    full_name: string | null;
    student_number: string | null;
    class: { id: number; name: string } | null;
  } | null;
  company: { id: number; name: string } | null;
  company_branch: { id: number; name: string } | null;
}

export interface WorkScheduleOptionFilters {
  company_branch_id?: number;
  company_id?: number;
  per_page?: number;
}

export interface ScheduleFilterOptions {
  branches: Array<{ id: number; company_id: number; name: string; address: string | null }>;
  academic_years: Array<{ id: number; name: string; is_active: boolean }>;
  internship_periods: Array<{
    id: number;
    academic_year_id: number;
    name: string;
    start_date: string;
    end_date: string;
    is_active: boolean;
  }>;
}

/** OverrideScheduleRequest */
export interface OverrideSchedulePayload {
  internship_placement_id: number;
  schedule_date: string;
  work_schedule_id: number;
  notes?: string | null;
}
