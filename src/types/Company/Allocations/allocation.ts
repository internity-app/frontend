import type { Placement, PlacementStatus } from '@/types/School/Placements/placement';

export const ALLOCATION_STATUS_OPTIONS: PlacementStatus[] = ['Pending', 'Active', 'Cancelled'];

export interface Allocation extends Placement {
  default_work_schedule: {
    id: number;
    name: string;
    work_start_time: string | null;
    work_end_time: string | null;
  } | null;
}

export interface AllocationFilters {
  page?: number;
  per_page?: number;
  search?: string;
  status?: string;
  internship_period_id?: number;
  company_id?: number;
}

export interface AllocationFilterOptionsParams {
  company_id?: number;
}

export interface AllocationFilterOptions {
  branches: Array<{ id: number; company_id: number; name: string }>;
  internship_periods: Array<{ id: number; academic_year_id: number; name: string; start_date: string; end_date: string; is_active: boolean }>;
  statuses: Array<{ value: PlacementStatus; label: string }>;
}

export interface AllocationFormOptionsParams {
  company_branch_id?: number;
  company_id?: number;
}

export interface PlacementAttendanceLocation {
  id: number;
  company_branch_id: number;
  company_branch_name: string | null;
  added_by_user_id: number | null;
  created_at: string | null;
}

export interface AddPlacementAttendanceLocationPayload {
  company_branch_id: number;
}

export interface AllocationFormOptions {
  branches: Array<{ id: number; company_id: number; name: string; address: string | null }>;
  supervisors: Array<{ id: number; name: string | null; position: string | null }>;
  work_schedules: Array<{ id: number; company_branch_id: number; name: string; work_start_time: string; work_end_time: string }>;
}

export interface AllocationPayload {
  company_branch_id: number;
  company_supervisor_id: number;
  default_work_schedule_id: number;
  status?: PlacementStatus | null;
  status_reason?: string | null;
  company_id?: number;
}
