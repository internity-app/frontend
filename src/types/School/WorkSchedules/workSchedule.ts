import type { WorkScheduleDayKey } from '@/types/Company/WorkSchedules/workSchedule';

export { WORK_SCHEDULE_DAYS } from '@/types/Company/WorkSchedules/workSchedule';
export type { WorkScheduleDayKey };

/**
 * Jadwal kerja milik sekolah (dipakai penempatan Sekolah & Wirausaha). Jam berformat "HH:mm".
 */
export interface SchoolWorkSchedule {
  id: number;
  school_id: number;
  name: string;
  work_start_time: string;
  work_end_time: string;
  late_after: string;
  is_monday: boolean;
  is_tuesday: boolean;
  is_wednesday: boolean;
  is_thursday: boolean;
  is_friday: boolean;
  is_saturday: boolean;
  is_sunday: boolean;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface SchoolWorkScheduleFilters {
  page?: number;
  per_page?: number;
  search?: string;
  is_active?: boolean;
}

export interface SchoolWorkSchedulePayload {
  name: string;
  work_start_time: string;
  work_end_time: string;
  late_after: string;
  is_monday?: boolean;
  is_tuesday?: boolean;
  is_wednesday?: boolean;
  is_thursday?: boolean;
  is_friday?: boolean;
  is_saturday?: boolean;
  is_sunday?: boolean;
  is_active?: boolean;
}

export type UpdateSchoolWorkSchedulePayload = Partial<SchoolWorkSchedulePayload>;
