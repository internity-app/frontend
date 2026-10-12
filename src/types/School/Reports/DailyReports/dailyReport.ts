export type DailyReportStatus = 'Draft' | 'Submitted' | 'Approved' | 'Revision' | 'Rejected';

export type DailyReportPlacementType = 'Industry' | 'Entrepreneurship' | 'School';

export type DailyReportExportFormat = 'excel' | 'pdf';

export const DAILY_REPORT_STATUS_OPTIONS: DailyReportStatus[] = ['Draft', 'Submitted', 'Approved', 'Revision', 'Rejected'];

export const DAILY_REPORT_STATUS_LABELS: Record<DailyReportStatus, string> = {
  Draft: 'Draf',
  Submitted: 'Menunggu Verifikasi',
  Approved: 'Disetujui',
  Revision: 'Perlu Revisi',
  Rejected: 'Ditolak',
};

export const DAILY_REPORT_EXPORT_FORMAT_OPTIONS: Array<{ value: DailyReportExportFormat; label: string }> = [
  { value: 'excel', label: 'Excel (.xlsx)' },
  { value: 'pdf', label: 'PDF (.pdf)' },
];

export interface DailyReportAttachment {
  id: number;
  file_path: string;
  file_name: string | null;
  file_size: number | null;
}

export interface DailyReportVerifier {
  id: number;
  full_name: string | null;
  signature: DailyReportAttachment | null;
}

// Mengikuti DailyReportResource
export interface DailyReport {
  id: number;
  internship_placement_id: number;
  placement_type: DailyReportPlacementType | null;
  student_name: string | null;
  nis: string | null;
  class_name: string | null;
  major_name: string | null;
  company_name: string | null;
  school_supervisor_name: string | null;
  report_date: string | null;
  start_time: string | null;
  end_time: string | null;
  work_description: string | null;
  tools: string | null;
  skills: string | null;
  obstacles: string | null;
  solutions: string | null;
  report_status: DailyReportStatus | null;
  verified_by: number | null;
  verified_at: string | null;
  verifier: DailyReportVerifier | null;
  feedback: string | null;
  attachments: DailyReportAttachment[];
  created_at: string | null;
  updated_at: string | null;
}

// Filter yang diterima DailyReportController::index (+ per_page, page)
export interface DailyReportFilters {
  page?: number;
  per_page?: number;
  search?: string;
  academic_year_id?: number;
  internship_period_id?: number;
  major_id?: number;
  class_id?: number;
  student_id?: number;
  company_id?: number;
  school_supervisor_id?: number;
  report_status?: DailyReportStatus;
  start_date?: string;
  end_date?: string;
}

// ExportDailyReportRequest: filter yang sama + format
export interface DailyReportExportParams extends Omit<DailyReportFilters, 'page' | 'per_page'> {
  format: DailyReportExportFormat;
}

// ReportService::getDailyReportsFilterOptions
export interface DailyReportFilterOptions {
  academic_years: Array<{ id: number; name: string; is_active: boolean }>;
  internship_periods: Array<{
    id: number;
    academic_year_id: number;
    name: string;
    start_date: string;
    end_date: string;
    is_active: boolean;
  }>;
  majors: Array<{ id: number; code: string; name: string }>;
  classes: Array<{ id: number; major_id: number; name: string; level: string | number | null }>;
  companies: Array<{ id: number; name: string }>;
}
