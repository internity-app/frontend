import type { DailyReportStatus } from '@/types/School/Reports/DailyReports/dailyReport';

export {
  DAILY_REPORT_STATUS_OPTIONS,
  DAILY_REPORT_STATUS_LABELS,
} from '@/types/School/Reports/DailyReports/dailyReport';
export type {
  DailyReport,
  DailyReportAttachment,
  DailyReportStatus,
} from '@/types/School/Reports/DailyReports/dailyReport';

// DailyReportController::index (student/daily-reports). Perhatikan: filter status bernama `status`, bukan `report_status`.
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
  start_date?: string;
  end_date?: string;
  status?: DailyReportStatus;
}

/** StoreDailyReportRequest (student_id diisi backend dari akun siswa). Lampiran: gambar jpg/png maks 5 MB. */
export interface DailyReportPayload {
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

/** UpdateDailyReportRequest: seluruh field opsional. `attachments` yang dikirim menggantikan seluruh lampiran lama. */
export type UpdateDailyReportPayload = Partial<DailyReportPayload>;

/** VerifyDailyReportRequest */
export interface VerifyDailyReportPayload {
  report_status: DailyReportStatus;
  feedback?: string | null;
}

// Status yang dapat dipilih pembimbing saat memverifikasi (Draft/Submitted adalah status siswa)
export const VERIFY_DAILY_REPORT_STATUS_OPTIONS: Array<{ value: DailyReportStatus; label: string; description: string }> = [
  { value: 'Approved', label: 'Setujui', description: 'Jurnal dinyatakan valid. Memerlukan tanda tangan tersimpan di akun Anda.' },
  { value: 'Revision', label: 'Perlu Revisi', description: 'Siswa diminta memperbaiki jurnal lalu mengirim ulang.' },
  { value: 'Rejected', label: 'Tolak', description: 'Jurnal ditolak. Siswa dapat memperbaiki dan mengirim ulang.' },
];

export const DAILY_REPORT_MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024;
export const DAILY_REPORT_ATTACHMENT_TYPES = ['image/jpeg', 'image/png'];
