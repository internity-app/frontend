import { WorkSchedule } from "./workSchedule";

export interface ScheduleDay {
  date: string;
  day: string;
  is_working_day: boolean;
  override_source: string | null;
  override_type: string | null;
  work_schedule: WorkSchedule | null;
  notes: string | null;
}

export interface StudentMonthlySchedule {
  placement_id: number;
  year: number;
  month: number;
  total_working_days: number;
  days: ScheduleDay[];
}

export interface StoreStudentOverridePayload {
  internship_placement_id: number;
  schedule_date: string; // Y-m-d
  work_schedule_id: number;
  notes?: string | null;
}
