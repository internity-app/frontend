import { WorkSchedule } from "../company/workSchedule";

export interface ScheduleDay {
  date: string;
  day: string;
  is_working_day: boolean;
  override_source: string | null;
  override_type: string | null;
  work_schedule: WorkSchedule | null;
  notes: string | null;
  leave_info?: {
    leave_type: string;
    reason: string;
  } | null;
}

export interface StudentMonthlySchedule {
  placement_id: number;
  year: number;
  month: number;
  total_working_days: number;
  days: ScheduleDay[];
}

export interface CalendarOverride {
  id: number;
  company_branch_id: number;
  branch_name?: string;
  start_date?: string;
  end_date?: string;
  override_type: string;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CalendarOverridePayload {
  company_branch_id?: number;
  internship_placement_id?: number;
  start_date?: string;
  end_date?: string;
  override_type?: string;
  work_schedule_id?: number;
  schedule_date?: string;
  notes?: string | null;
}
export type BranchOverride = CalendarOverride;
export type StoreBranchCalendarOverridePayload = CalendarOverridePayload;
export type StoreStudentOverridePayload = CalendarOverridePayload;