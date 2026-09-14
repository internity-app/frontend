import { ScheduleDay } from "../attendance/calendarOverride";

export interface DailyScheduleItem {
  date: string;
  day_name: string;
  is_work_day: boolean;
  work_start_time: string | null;
  work_end_time: string | null;
  late_after: string | null;
  override_name?: string | null;
  is_holiday?: boolean;
  holiday_name?: string | null;
}

export interface BranchOverrideItem {
  id: number;
  company_branch_id: number;
  override_date: string;
  override_name: string;
  is_closed: boolean;
  work_start_time?: string | null;
  work_end_time?: string | null;
  late_after?: string | null;
  notes?: string | null;
}

export interface HolidayItem {
  id: number;
  holiday_date: string;
  holiday_name: string;
  description?: string | null;
}

export interface StudentScheduleResponse {
  placement_id?: number;
  student_id?: number;
  student_name?: string;
  company_name?: string;
  branch_name?: string;
  work_schedule_name?: string;
  work_start_time?: string;
  work_end_time?: string;
  late_after?: string;
  year?: number;
  month?: number;
  total_working_days?: number;
  days?: ScheduleDay[];
  daily_schedules?: DailyScheduleItem[];
  overrides?: BranchOverrideItem[];
  holidays?: HolidayItem[];
}
