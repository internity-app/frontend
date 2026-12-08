import type { BadgeVariants } from '@/components/ui/badge';
import type { ReportExportFormat } from '@/types/api';
import type { PlacementStatus } from '@/types/School/Placements/placement';
import type { PlacementAssessment } from '@/types/School/Assessments/assessment';

export type AssessmentEvaluationStatus = 'all' | 'completed' | 'pending_school' | 'pending_company' | 'ungraded';

export const ASSESSMENT_EVALUATION_VARIANTS: Record<AssessmentEvaluationStatus, BadgeVariants['variant']> = {
  all: 'outline',
  completed: 'success',
  pending_school: 'warning',
  pending_company: 'warning',
  ungraded: 'destructive',
};

export type AssessmentReportSortBy =
  | 'latest'
  | 'oldest'
  | 'score_desc'
  | 'score_asc'
  | 'student_name_asc'
  | 'student_name_desc'
  | 'nis_asc';

export const EVALUATION_STATUS_OPTIONS: AssessmentEvaluationStatus[] = [
  'completed',
  'pending_school',
  'pending_company',
  'ungraded',
];

export const ASSESSMENT_SORT_OPTIONS: AssessmentReportSortBy[] = [
  'latest',
  'oldest',
  'score_desc',
  'score_asc',
  'student_name_asc',
  'student_name_desc',
  'nis_asc',
];

export interface AssessmentReportFilters {
  page?: number;
  per_page?: number;
  search?: string;
  class_id?: number;
  major_id?: number;
  internship_period_id?: number;
  company_id?: number;
  company_branch_id?: number;
  school_supervisor_id?: number;
  student_id?: number;
  status?: PlacementStatus;
  evaluation_status?: AssessmentEvaluationStatus;
  predicate?: string;
  sort_by?: AssessmentReportSortBy;
}

export interface AssessmentExportParams extends Omit<AssessmentReportFilters, 'page' | 'per_page'> {
  format?: ReportExportFormat;
}

export interface AssessmentReportItem {
  id: number | null;
  is_complete: boolean;
  student: {
    id: number;
    nis: string | null;
    name: string | null;
    class: string | null;
    major: string | null;
    major_code: string | null;
  } | null;
  company: { id: number; name: string } | null;
  company_branch: { id: number; name: string } | null;
  school_supervisor: { id: number; name: string | null } | null;
  school_score: number | null;
  company_score: number | null;
  final_score: number | null;
  predicate: string | null;
  status: PlacementStatus | null;
  evaluation_status: AssessmentEvaluationStatus | null;
  assessments: PlacementAssessment[];
}

export interface AssessmentReportFilterOptions {
  academic_years: Array<{ id: number; name: string; is_active: boolean }>;
  internship_periods: Array<{
    id: number;
    academic_year_id: number;
    name: string;
    start_date: string;
    end_date: string;
    is_active: boolean;
  }>;
  majors: Array<{ id: number; code: string | null; name: string }>;
  classes: Array<{ id: number; major_id: number; name: string; level: string | number | null }>;
  predicates: string[];
}

export interface AssessmentReportFilterOptionsParams {
  academic_year_id?: number;
  major_id?: number;
}
