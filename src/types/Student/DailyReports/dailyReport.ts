import type { DailyReportStatus } from '@/types/School/Reports/DailyReports/dailyReport';

export {
  DAILY_REPORT_STATUS_OPTIONS,
} from '@/types/School/Reports/DailyReports/dailyReport';
export type {
  DailyReport,
  DailyReportAttachment,
  DailyReportStatus,
} from '@/types/School/Reports/DailyReports/dailyReport';

export interface DailyReportFilters {
  page?: number;
  per_page?: number;
  search?: string;
  student_id?: number;
  class_id?: number;
  major_id?: number;
  company_id?: number;
  company_branch_id?: number;
  internship_period_id?: number;
  internship_placement_id?: number;
  start_date?: string;
  end_date?: string;
  /**
   * Filter status bernama `status`, bukan `report_status`.
   */
  status?: DailyReportStatus;
}

export type DailyReportExportPdfParams = Pick<DailyReportFilters, 'internship_placement_id' | 'start_date' | 'end_date'>;

export interface DailyReportPayload {
  /**
   * Hanya dikirim saat membuat jurnal untuk siswa dengan lebih dari satu penempatan aktif.
   */
  internship_placement_id?: number;
  report_date: string;
  start_time?: string | null;
  end_time?: string | null;
  work_description: string;
  tools?: string | null;
  skills?: string | null;
  obstacles?: string | null;
  solutions?: string | null;
  attachments?: File[];
}

/**
 * `attachments` yang dikirim menggantikan seluruh lampiran lama.
 */
export type UpdateDailyReportPayload = Partial<DailyReportPayload>;

export interface VerifyDailyReportPayload {
  report_status: DailyReportStatus;
  feedback?: string | null;
}

export interface BulkVerifyDailyReportPayload extends VerifyDailyReportPayload {
  daily_report_ids: number[];
}

export const VERIFY_DAILY_REPORT_STATUS_OPTIONS: Array<{ value: DailyReportStatus }> = [
  { value: 'Approved' },
  { value: 'Revision' },
  { value: 'Rejected' },
];

export const DAILY_REPORT_MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024;
export const DAILY_REPORT_ATTACHMENT_TYPES = ['image/jpeg', 'image/png'];
