import type { AlumniCareerStatus, TracerStudy } from '@/types/School/TracerStudy/tracerStudy';

export { ALUMNI_CAREER_STATUS_VARIANTS, CAREER_STATUS_OPTIONS } from '@/types/School/TracerStudy/tracerStudy';
export type { AlumniCareerStatus, TracerCondition, TracerStudy } from '@/types/School/TracerStudy/tracerStudy';

export type StudentStatus = 'Active' | 'Alumni' | 'Inactive';

export interface AlumniProfile {
  student_id: number;
  nis: string | null;
  full_name: string | null;
  email: string | null;
  status: StudentStatus;
  class_name: string | null;
  major_name: string | null;
  academic_year: string | null;
  placements_count: number;
  has_submitted_tracer: boolean;
  latest_tracer: TracerStudy | null;
}

/**
 * Setiap pengiriman membuat catatan tracer baru (riwayat).
 */
export interface StoreAlumniTracerConditionPayload {
  career_status: AlumniCareerStatus;
  institution_name?: string | null;
  position_or_major?: string | null;
  income_range?: string | null;
  is_major_aligned?: boolean | null;
}

export interface StoreAlumniTracerPayload {
  conditions: StoreAlumniTracerConditionPayload[];
  waiting_period_months?: number | null;
  academic_year_id?: number | null;
  notes?: string | null;
}

export const MAX_TRACER_CONDITIONS = 4;

export const CAREER_STATUSES_WITH_INCOME: AlumniCareerStatus[] = ['Employed', 'Entrepreneur'];

export const CAREER_STATUSES_REQUIRING_INSTITUTION: AlumniCareerStatus[] = ['Employed', 'HigherEducation', 'Entrepreneur'];

export const INCOME_RANGE_OPTIONS: string[] = [
  '< Rp1 juta',
  'Rp1 - 3 juta',
  'Rp3 - 5 juta',
  'Rp5 - 10 juta',
  '> Rp10 juta',
];
