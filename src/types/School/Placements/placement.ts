import type { Company } from '@/types/School/Companies/company';

export type PlacementType ='Industry' | 'Entrepreneurship' | 'School';

export type PlacementStatus = 'Draft' | 'Pending' | 'Active' | 'Completed' | 'Cancelled' | 'Dropped';

export const PLACEMENT_TYPE_OPTIONS: Array<{ value: PlacementType; label: string; description: string }> = [
  { value: 'Industry', label: 'Industri (DUDI)', description: 'Siswa ditempatkan di perusahaan mitra. Perusahaan wajib dipilih.' },
  { value: 'Entrepreneurship', label: 'Wirausaha', description: 'Siswa menjalankan usaha sendiri. Tidak memerlukan perusahaan mitra.' },
  { value: 'School', label: 'Sekolah', description: 'PKL dilakukan di lingkungan sekolah. Tidak memerlukan perusahaan mitra.' }
];

export const PLACEMENT_STATUS_OPTIONS: PlacementStatus[] = ['Draft', 'Pending', 'Active', 'Completed', 'Cancelled', 'Dropped'];

export const PLACEMENT_STATUS_LABELS: Record<PlacementStatus, string> = {
  Draft: 'Draf',
  Pending: 'Menunggu',
  Active: 'Aktif',
  Completed: 'Selesai',
  Cancelled: 'Dibatalkan',
  Dropped: 'Mengundurkan Diri',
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
  company_supervisor: { id: number; full_name: string | null } | null;
  school_supervisor: { id: number; full_name: string | null; employee_number: string | null } | null;
  school_assessment_template: { id: number; name: string } | null;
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

// Status yang bisa dipilih di filter Finalisasi (penempatan yang sudah Selesai tidak bisa difinalisasi ulang)
export const FINALIZABLE_STATUS_OPTIONS: PlacementStatus[] = ['Active', 'Pending', 'Draft', 'Cancelled', 'Dropped'];

// Mengikuti return InternshipPlacementService::batchFinalizePlacements.
// `skipped` berupa map placement_id -> alasan (array kosong jika tidak ada yang dilewati).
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
  school_assessment_template_id: number;
  placement_type: PlacementType;
  default_work_schedule_id?: number | null;
  start_date: string;
  end_date: string;
  status?: PlacementStatus;
  notes?: string | null;
  status_reason?: string | null;
  continued_from_placement_id?: number | null;
}

export interface FormOptions {
  internship_periods: Array<{ id: number; academic_year_id: number; name: string; start_date: string; end_date: string; is_active: boolean }>;
  available_students: Array<{ id: number; name: string | null; student_number: string | null; class_name: string | null }>;
  companies: Array<{ id: number; name: string }>;
  supervisors: Array<{ id: number; name: string | null; employee_number: string | null }>;
  assessment_templates: Array<{ id: number; major_id: number | null; name: string }>;
}

export interface FilterOptions {
  academic_years: Array<{ id: number; name: string; is_active: boolean }>;
  internship_periods: Array<{ id: number; academic_year_id: number; name: string; start_date: string; end_date: string; is_active: boolean }>;
  companies: Array<{ id: number; name: string }>;
  supervisors: Array<{ id: number; name: string | null; employee_number: string | null }>;
}

// PlacementGroupType & ExportFormat di backend
export type PlacementGroupType = 'student' | 'major' | 'company' | 'class';
export type PlacementExportFormat = 'excel' | 'pdf';

export const PLACEMENT_GROUP_OPTIONS: Array<{ value: PlacementGroupType; label: string }> = [
  { value: 'student', label: 'Per Siswa' },
  { value: 'major', label: 'Per Jurusan' },
  { value: 'company', label: 'Per Perusahaan' },
  { value: 'class', label: 'Per Kelas' },
];

export const PLACEMENT_EXPORT_FORMAT_OPTIONS: Array<{ value: PlacementExportFormat; label: string }> = [
  { value: 'excel', label: 'Excel (.xlsx)' },
  { value: 'pdf', label: 'PDF' },
];

// PlacementReportRequest (GET school/reports/placements/export)
export interface PlacementExportParams {
  group_by?: PlacementGroupType;
  format?: PlacementExportFormat;
  class_id?: number;
  major_id?: number;
  company_id?: number;
  academic_year_id?: number;
  search?: string;
}

// ExportDocumentationZipRequest: wajib salah satu dari internship_placement_id / class_id
export interface PlacementDocumentationExportParams {
  internship_placement_id?: number;
  class_id?: number;
}

// PlacementController::getRecommendedCompanies -> CompanyResource::collection
// (total_quota dari service tidak ikut ke JSON; available_quota dihitung ulang oleh resource dari student_quota)
export type RecommendedCompany = Company;

// PlacementController::import -> 202 + ImportBatchResource (diproses di latar belakang)
export type { ImportBatch as PlacementImportResult } from '@/types/School/Imports/importBatch';
