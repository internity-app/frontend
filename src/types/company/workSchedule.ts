export interface WorkSchedule {
  id: number;
  company_branch_id: number;
  name: string;
  check_in_start: string;
  check_in_end: string;
  check_out_start: string;
  check_out_end: string;
  late_after: string;
  is_monday: boolean;
  is_tuesday: boolean;
  is_wednesday: boolean;
  is_thursday: boolean;
  is_friday: boolean;
  is_saturday: boolean;
  is_sunday: boolean;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface WorkSchedulePayload {
  name: string;
  check_in_start: string;
  check_in_end: string;
  check_out_start: string;
  check_out_end: string;
  late_after: string;
  company_branch_id: number;
  is_monday?: boolean;
  is_tuesday?: boolean;
  is_wednesday?: boolean;
  is_thursday?: boolean;
  is_friday?: boolean;
  is_saturday?: boolean;
  is_sunday?: boolean;
  is_active?: boolean;
}