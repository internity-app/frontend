export type WorkScheduleDayKey =
  | 'is_monday'
  | 'is_tuesday'
  | 'is_wednesday'
  | 'is_thursday'
  | 'is_friday'
  | 'is_saturday'
  | 'is_sunday';

export const WORK_SCHEDULE_DAYS: Array<{ key: WorkScheduleDayKey; short: string; label: string }> = [
  { key: 'is_monday', short: 'Sen', label: 'Senin' },
  { key: 'is_tuesday', short: 'Sel', label: 'Selasa' },
  { key: 'is_wednesday', short: 'Rab', label: 'Rabu' },
  { key: 'is_thursday', short: 'Kam', label: 'Kamis' },
  { key: 'is_friday', short: 'Jum', label: 'Jumat' },
  { key: 'is_saturday', short: 'Sab', label: 'Sabtu' },
  { key: 'is_sunday', short: 'Min', label: 'Minggu' },
];

/** Mengikuti WorkScheduleResource. Jam berformat "HH:mm" (disimpan backend sebagai string). */
export interface WorkSchedule {
  id: number;
  company_branch_id: number;
  company_branch: { id: number; name: string } | null;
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

/** Filter yang benar-benar diterapkan backend: search, company_id (via cabang), company_branch_id. */
export interface WorkScheduleFilters {
  page?: number;
  per_page?: number;
  search?: string;
  company_id?: number;
  company_branch_id?: number;
}

/** StoreWorkScheduleRequest: cabang, nama, dan tiga jam wajib; hari dan status opsional. */
export interface WorkSchedulePayload {
  company_branch_id: number;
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

/** UpdateWorkScheduleRequest: seluruh field opsional. */
export type UpdateWorkSchedulePayload = Partial<WorkSchedulePayload>;
