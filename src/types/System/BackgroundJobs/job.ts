import type { BadgeVariants } from '@/components/ui/badge';

export type ExportStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type ImportStatus = 'pending' | 'processing' | 'completed' | 'failed';

export type ExportType =
  | 'excel_attendance'
  | 'pdf_attendance'
  | 'excel_daily_report'
  | 'pdf_daily_report'
  | 'pdf_student_summary'
  | 'excel_placement'
  | 'pdf_placement'
  | 'excel_assessment'
  | 'pdf_assessment'
  | 'excel_feedback'
  | 'pdf_feedback'
  | 'zip_alumni_archive'
  | 'excel_leave_recap'
  | 'pdf_leave_recap'
  | 'excel_student_list'
  | 'pdf_student_list'
  | 'excel_partner_company_list'
  | 'pdf_partner_company_list'
  | 'excel_certificate_register'
  | 'pdf_certificate_register'
  | 'excel_audit_log';

export const EXPORT_TYPES: ExportType[] = [
  'excel_attendance',
  'pdf_attendance',
  'excel_daily_report',
  'pdf_daily_report',
  'pdf_student_summary',
  'excel_placement',
  'pdf_placement',
  'excel_assessment',
  'pdf_assessment',
  'excel_feedback',
  'pdf_feedback',
  'zip_alumni_archive',
  'excel_leave_recap',
  'pdf_leave_recap',
  'excel_student_list',
  'pdf_student_list',
  'excel_partner_company_list',
  'pdf_partner_company_list',
  'excel_certificate_register',
  'pdf_certificate_register',
  'excel_audit_log',
];

export const EXPORT_STATUSES: ExportStatus[] = ['pending', 'processing', 'completed', 'failed'];

export const EXPORT_STATUS_VARIANTS: Record<ExportStatus, BadgeVariants['variant']> = {
  pending: 'warning',
  processing: 'teal',
  completed: 'success',
  failed: 'destructive',
};

export interface ExportBatch {
  id: number;
  user_id: number;
  type: ExportType;
  status: ExportStatus;
  total_rows: number;
  processed_rows: number;
  progress_percentage: number;
  total_records: number;
  processed_records: number;
  download_url: string | null;
  download_stream_url: string | null;
  error_message: string | null;
  expires_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExportBatchFilters {
  type?: ExportType;
  status?: ExportStatus;
  page?: number;
  per_page?: number;
}

export interface ImportBatch {
  id: number;
  user_id: number;
  school_id: number | null;
  type: string;
  status: ImportStatus;
  total_rows: number;
  processed_rows: number;
  progress_percentage: number;
  success_count: number;
  skipped_count: number;
  failed_count: number;
  error_logs: Array<Record<string, unknown>>;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TrackedJob {
  id: number;
  type: 'export' | 'import';
  status: 'processing' | 'completed' | 'failed';
  progress: number;
  title: string;
  details?: ExportBatch | ImportBatch;
  errorMessage?: string;
}
