import type { BadgeVariants } from '@/components/ui/badge';

export type AlumniCareerStatus = 'Employed' | 'HigherEducation' | 'Entrepreneur' | 'Other';

export const ALUMNI_CAREER_STATUS_VARIANTS: Record<AlumniCareerStatus, BadgeVariants['variant']> = {
  Employed: 'success',
  HigherEducation: 'teal',
  Entrepreneur: 'warning',
  Other: 'secondary',
};

export const CAREER_STATUS_OPTIONS: AlumniCareerStatus[] = ['Employed', 'HigherEducation', 'Entrepreneur', 'Other'];

export interface TracerStudyStudent {
  id: number;
  student_number: string | null;
  full_name: string | null;
  email: string | null;
  class_name: string | null;
  major_name: string | null;
}

export interface TracerCondition {
  id: number;
  career_status: AlumniCareerStatus;
  institution_name: string | null;
  position_or_major: string | null;
  income_range: string | null;
  is_major_aligned: boolean;
}

export interface TracerStudy {
  id: number;
  school_id: number;
  student_id: number;
  academic_year_id: number | null;
  tracer_year: number;
  conditions: TracerCondition[];
  waiting_period_months: number | null;
  notes: string | null;
  submitted_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  student: TracerStudyStudent | null;
  academic_year_name: string | null;
}

export interface TracerStudyFilters {
  page?: number;
  per_page?: number;
  search?: string;
  academic_year_id?: number;
  tracer_year?: number;
  major_id?: number;
  career_status?: AlumniCareerStatus;
  is_major_aligned?: 'true' | 'false';
}

export interface TracerStudySummaryFilters {
  academic_year_id?: number;
  tracer_year?: number;
}

export interface TracerStudySummaryCounts {
  employed: number;
  higher_education: number;
  entrepreneur: number;
  other: number;
  bmw_total: number;
  multi_condition: number;
  major_aligned: number;
}

export interface TracerStudySummary {
  total_respondents: number;
  counts: TracerStudySummaryCounts;
  percentages: TracerStudySummaryCounts;
  average_waiting_period_months: number | null;
}

export interface AlumniArchiveExportPayload {
  academic_year_id?: number;
  internship_period_id?: number;
  major_id?: number;
  class_id?: number;
}

export interface TracerStudyFilterOptions {
  tracer_years: number[];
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
}

export type { DownloadedFile } from '@/types/api';
