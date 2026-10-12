import type { PlacementStatus } from '@/types/School/Placements/placement';

export type AssessmentEvaluationStatus = 'all' | 'completed' | 'pending_school' | 'pending_company' | 'ungraded';

export type AssessmentReportSortBy =
  | 'latest'
  | 'oldest'
  | 'score_desc'
  | 'score_asc'
  | 'student_name_asc'
  | 'student_name_desc'
  | 'nis_asc';

export type AssessmentExportFormat = 'excel' | 'pdf';

export const EVALUATION_STATUS_OPTIONS: AssessmentEvaluationStatus[] = [
  'completed',
  'pending_school',
  'pending_company',
  'ungraded',
];

export const EVALUATION_STATUS_LABELS: Record<AssessmentEvaluationStatus, string> = {
  all: 'Semua',
  completed: 'Lengkap',
  pending_school: 'Menunggu Nilai Sekolah',
  pending_company: 'Menunggu Nilai Perusahaan',
  ungraded: 'Belum Dinilai',
};

export const ASSESSMENT_SORT_OPTIONS: AssessmentReportSortBy[] = [
  'latest',
  'oldest',
  'score_desc',
  'score_asc',
  'student_name_asc',
  'student_name_desc',
  'nis_asc',
];

export const ASSESSMENT_SORT_LABELS: Record<AssessmentReportSortBy, string> = {
  latest: 'Terbaru',
  oldest: 'Terlama',
  score_desc: 'Nilai Akhir Tertinggi',
  score_asc: 'Nilai Akhir Terendah',
  student_name_asc: 'Nama Siswa (A-Z)',
  student_name_desc: 'Nama Siswa (Z-A)',
  nis_asc: 'NIS Terkecil',
};

export const ASSESSMENT_EXPORT_FORMAT_OPTIONS: Array<{ value: AssessmentExportFormat; label: string }> = [
  { value: 'excel', label: 'Excel (.xlsx)' },
  { value: 'pdf', label: 'PDF' },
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
  min_score?: number;
  max_score?: number;
  predicate?: string;
  sort_by?: AssessmentReportSortBy;
}

// ExportAssessmentReportRequest: filter yang sama (tanpa paginasi) + format
export interface AssessmentExportParams extends Omit<AssessmentReportFilters, 'page' | 'per_page'> {
  format?: AssessmentExportFormat;
}

export interface AssessmentScoreComponent {
  id: number;
  component_name: string | null;
  weight: number | null;
  maximum_score: number | null;
  score: number;
  notes: string | null;
}

export interface AssessmentDetail {
  id: number;
  total_score: number | null;
  notes: string | null;
  scores?: AssessmentScoreComponent[];
  school_assessment_template?: { id: number; name: string };
  company_assessment_template?: { id: number; name: string };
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
  school_assessment: AssessmentDetail | null;
  company_assessment: AssessmentDetail | null;
}
