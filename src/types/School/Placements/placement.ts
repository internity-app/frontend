import type { ReportExportFormat } from '@/types/api';
import type { Company } from '@/types/School/Companies/company';

export type PlacementType = 'Industry' | 'School';

export type PlacementStatus = 'Draft' | 'Pending' | 'Active' | 'Completed' | 'Cancelled' | 'Dropped';

export const PLACEMENT_TYPE_OPTIONS: Array<{ value: PlacementType }> = [
  { value: 'Industry' },
  { value: 'School' }
];

export const PLACEMENT_STATUS_OPTIONS: PlacementStatus[] = ['Draft', 'Pending', 'Active', 'Completed', 'Cancelled', 'Dropped'];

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
  draft_hold_expires_at: string | null;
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
  assigned_to_me?: boolean;
  major_id?: number;
  class_id?: number;
  student_id?: number;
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

export type PlacementUpdatePayload = Omit<PlacementPayload, 'student_id' | 'continued_from_placement_id'>;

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
}

export interface FormOptions {
  internship_periods: Array<{ id: number; academic_year_id: number; name: string; start_date: string; end_date: string; is_active: boolean }>;
  available_students: Array<{ id: number; name: string | null; student_number: string | null; class_name: string | null; major_id: number | null; occupying_placements_count: number }>;
  companies: Array<{ id: number; name: string }>;
  supervisors: Array<{ id: number; name: string | null; employee_number: string | null }>;
  work_schedules: Array<{ id: number; name: string; work_start_time: string; work_end_time: string }>;
}

export type FormOptionsCategory = 'all' | 'internship_periods' | 'available_students' | 'companies' | 'supervisors' | 'work_schedules';

export interface FormOptionsParams {
  category?: FormOptionsCategory;
  search?: string;
  limit?: number;
  internship_period_id?: number;
  major_id?: number;
  target_id?: number;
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

export const PLACEMENT_GROUP_OPTIONS: Array<{ value: PlacementGroupType }> = [
  { value: 'student' },
  { value: 'major' },
  { value: 'company' },
  { value: 'class' },
];

export const PLACEMENT_EXPORT_FORMAT_OPTIONS: Array<{ value: ReportExportFormat; label: string }> = [
  { value: 'xlsx', label: 'Excel (.xlsx)' },
  { value: 'pdf', label: 'PDF' },
];

export interface PlacementExportParams {
  group_by?: PlacementGroupType;
  format?: ReportExportFormat;
  class_id?: number;
  major_id?: number;
  company_id?: number;
  status?: string;
  school_supervisor_id?: number;
  academic_year_id?: number;
  search?: string;
}

export type RecommendedCompany = Company;
