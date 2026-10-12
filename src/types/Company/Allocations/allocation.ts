import type { Placement, PlacementStatus } from '@/types/School/Placements/placement';

// PlacementResource (dipakai MentorAllocationController) + relasi jadwal kerja bawaan
export interface Allocation extends Placement {
  default_work_schedule: {
    id: number;
    name: string;
    work_start_time: string | null;
    work_end_time: string | null;
  } | null;
}

// MentorAllocationController::index hanya meneruskan status, internship_period_id, search, per_page
// dan company_id (wajib untuk super admin; akun perusahaan otomatis dari akun).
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

// InternshipPlacementService::getMentorAllocationFilterOptions
export interface AllocationFilterOptions {
  branches: Array<{ id: number; company_id: number; name: string }>;
  internship_periods: Array<{ id: number; academic_year_id: number; name: string; start_date: string; end_date: string; is_active: boolean }>;
  statuses: Array<{ value: PlacementStatus; label: string }>;
}

// InternshipPlacementService::getMentorAllocationFormOptions
export interface AllocationFormOptions {
  branches: Array<{ id: number; company_id: number; name: string; address: string | null }>;
  supervisors: Array<{ id: number; name: string | null; employee_number: string | null }>;
  work_schedules: Array<{ id: number; company_branch_id: number; name: string; start_time?: string | null; end_time?: string | null; work_start_time?: string | null; work_end_time?: string | null }>;
}

// UpdateAllocationRequest
export interface AllocationPayload {
  company_branch_id: number;
  company_supervisor_id: number;
  default_work_schedule_id: number;
  status?: PlacementStatus | null;
  status_reason?: string | null;
  company_id?: number;
}
