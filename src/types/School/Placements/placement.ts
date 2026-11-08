import type { Company } from '@/types/School/Companies/company';

export type PlacementType = 'Industry' | 'School';

export type PlacementStatus = 'Draft' | 'Pending' | 'Active' | 'Completed' | 'Cancelled' | 'Dropped';

export const PLACEMENT_TYPE_OPTIONS: Array<{ value: PlacementType }> = [
  { value: 'Industry' },
  { value: 'School' }
];

export const PLACEMENT_STATUS_OPTIONS: PlacementStatus[] = ['Draft', 'Pending', 'Active', 'Completed', 'Cancelled', 'Dropped'];

/** Mengikuti PlacementStatus::allowedTransitions() di backend; transisi lain ditolak dengan HTTP 422. */
export const PLACEMENT_STATUS_TRANSITIONS: Record<PlacementStatus, PlacementStatus[]> = {
  Draft: ['Pending', 'Active', 'Cancelled'],
  Pending: ['Active', 'Cancelled', 'Dropped'],
  Active: ['Completed', 'Cancelled', 'Dropped'],
  Completed: [],
  Cancelled: [],
  Dropped: [],
};

export interface PlacementStudentSummary {
  id: number;
  full_name: string | null;
  student_number: string | null;
  class: {
    id: number;
    name: string;
    major: { id: number; code: string; name: string } | null;
  } | null;
}

export interface Placement {
  id: number;
  placement_type: PlacementType;
  school_name: string | null;
  start_date: string | null;
  end_date: string | null;
  actual_end_date: string | null;
  status: PlacementStatus;
  notes: string | null;
  internship_period: { id: number; name: string } | null;
  student: PlacementStudentSummary | null;
  company: { id: number; name: string } | null;
  company_branch: { id: number; name: string } | null;
  company_supervisor: { id: number; full_name: string | null; phone_number: string | null } | null;
  school_supervisor: { id: number; full_name: string | null; employee_number: string | null } | null;
  default_work_schedule_id: number | null;
  continued_from_placement_id: number | null;
  created_at: string | null;
}

export interface PlacementFilters {
  page?: number;
  per_page?: number;
  search?: string;
  status?: string;
  internship_period_id?: number;
  company_id?: number;
  school_supervisor_id?: number;
  major_id?: number;
  class_id?: number;
  student_id?: number;
}

/**
 * Penempatan yang sudah Selesai tidak bisa difinalisasi ulang.
 */
export const FINALIZABLE_STATUS_OPTIONS: PlacementStatus[] = ['Active', 'Pending', 'Draft', 'Cancelled', 'Dropped'];

/**
 * `skipped` berupa map placement_id -> alasan (array kosong jika tidak ada yang dilewati).
 */
export interface BatchFinalizePlacementResult {
  total_requested: number;
  total_finalized: number;
  finalized_ids: number[];
  skipped: Record<string, string> | string[];
}

export interface PlacementPayload {
  internship_period_id: number;
  student_id: number;
  company_id?: number | null;
  company_branch_id?: number | null;
  company_supervisor_id?: number | null;
  school_supervisor_id: number;
  placement_type: PlacementType;
  default_work_schedule_id?: number | null;
  start_date: string;
  end_date: string;
  status?: PlacementStatus;
  notes?: string | null;
  status_reason?: string | null;
  continued_from_placement_id?: number | null;
}

export interface PlacementBulkMapping {
  placement_type: PlacementType;
  company_id?: number | null;
  school_supervisor_id: number;
  default_work_schedule_id?: number | null;
  student_ids: number[];
}

export interface PlacementBulkPayload {
  status?: PlacementStatus;
  internship_period_id: number;
  start_date: string;
  end_date: string;
  notes?: string | null;
  mappings: PlacementBulkMapping[];
}

export interface PickedStudent {
  id: number;
  label: string;
  majorId?: number | null;
}

export interface FormOptions {
  internship_periods: Array<{ id: number; academic_year_id: number; name: string; start_date: string; end_date: string; is_active: boolean }>;
  available_students: Array<{ id: number; name: string | null; student_number: string | null; class_name: string | null; major_id: number | null }>;
  companies: Array<{ id: number; name: string }>;
  supervisors: Array<{ id: number; name: string | null; employee_number: string | null }>;
  work_schedules: Array<{ id: number; name: string; work_start_time: string; work_end_time: string }>;
}

export interface FormOptionsParams {
  student_search?: string;
  company_search?: string;
  supervisor_search?: string;
  limit?: number;
}

export interface FilterOptionsParams {
  company_search?: string;
  supervisor_search?: string;
  limit?: number;
}

export interface FilterOptions {
  academic_years: Array<{ id: number; name: string; is_active: boolean }>;
  internship_periods: Array<{ id: number; academic_year_id: number; name: string; start_date: string; end_date: string; is_active: boolean }>;
  companies: Array<{ id: number; name: string }>;
  supervisors: Array<{ id: number; name: string | null; employee_number: string | null }>;
}

export type PlacementGroupType = 'student' | 'major' | 'company' | 'class';
export type PlacementExportFormat = 'excel' | 'pdf';

export const PLACEMENT_GROUP_OPTIONS: Array<{ value: PlacementGroupType }> = [
  { value: 'student' },
  { value: 'major' },
  { value: 'company' },
  { value: 'class' },
];

export const PLACEMENT_EXPORT_FORMAT_OPTIONS: Array<{ value: PlacementExportFormat; label: string }> = [
  { value: 'excel', label: 'Excel (.xlsx)' },
  { value: 'pdf', label: 'PDF' },
];

export interface PlacementExportParams {
  group_by?: PlacementGroupType;
  format?: PlacementExportFormat;
  class_id?: number;
  major_id?: number;
  company_id?: number;
  academic_year_id?: number;
  search?: string;
}

export type RecommendedCompany = Company;

