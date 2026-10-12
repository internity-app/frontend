export type AlumniCareerStatus = 'Employed' | 'HigherEducation' | 'Entrepreneur' | 'Other';

export const CAREER_STATUS_OPTIONS: AlumniCareerStatus[] = ['Employed', 'HigherEducation', 'Entrepreneur', 'Other'];

export const CAREER_STATUS_LABELS: Record<AlumniCareerStatus, string> = {
  Employed: 'Bekerja',
  HigherEducation: 'Melanjutkan Pendidikan',
  Entrepreneur: 'Berwirausaha',
  Other: 'Lainnya',
};

export interface TracerStudyStudent {
  id: number;
  student_number: string | null;
  full_name: string | null;
  email: string | null;
  class_name: string | null;
  major_name: string | null;
}

export interface TracerStudy {
  id: number;
  school_id: number;
  student_id: number;
  academic_year_id: number | null;
  career_status: AlumniCareerStatus | null;
  institution_name: string | null;
  position_or_major: string | null;
  income_range: string | null;
  is_major_aligned: boolean;
  waiting_period_months: number | null;
  notes: string | null;
  submitted_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  student: TracerStudyStudent | null;
  academic_year_name: string | null;
}

// Filter yang didukung backend untuk index & export (AlumniTracerController)
export interface TracerStudyFilters {
  page?: number;
  per_page?: number;
  search?: string;
  academic_year_id?: number;
  major_id?: number;
  career_status?: AlumniCareerStatus;
  // Dikirim sebagai 'true' / 'false' (backend memakai filter_var boolean)
  is_major_aligned?: 'true' | 'false';
}

// Endpoint summary hanya menerima academic_year_id
export interface TracerStudySummaryFilters {
  academic_year_id?: number;
}

export interface TracerStudySummaryCounts {
  employed: number;
  higher_education: number;
  entrepreneur: number;
  other: number;
  bmw_total: number;
  major_aligned: number;
}

export interface TracerStudySummary {
  total_respondents: number;
  counts: TracerStudySummaryCounts;
  percentages: TracerStudySummaryCounts;
  average_waiting_period_months: number | null;
}

// POST school/alumni/export-archive-zip
export interface AlumniArchiveExportPayload {
  academic_year_id?: number;
  internship_period_id?: number;
  major_id?: number;
  class_id?: number;
  include_certificates: boolean;
  include_reports: boolean;
}

export type { DownloadedFile } from '@/types/api';
