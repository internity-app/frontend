import type { AlumniCareerStatus, TracerStudy } from '@/types/School/TracerStudy/tracerStudy';

export { CAREER_STATUS_OPTIONS, CAREER_STATUS_LABELS } from '@/types/School/TracerStudy/tracerStudy';
export type { AlumniCareerStatus, TracerStudy } from '@/types/School/TracerStudy/tracerStudy';

// StudentStatus di backend; tracer study hanya dapat dikirim oleh siswa berstatus Alumni
export type StudentStatus = 'Active' | 'Alumni' | 'Inactive';

export const STUDENT_STATUS_LABELS: Record<StudentStatus, string> = {
  Active: 'Siswa Aktif',
  Alumni: 'Alumni',
  Inactive: 'Tidak Aktif',
};

/** AlumniProfileResource */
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

/** StoreAlumniTracerRequest. Setiap pengiriman membuat catatan tracer baru (riwayat). */
export interface StoreAlumniTracerPayload {
  career_status: AlumniCareerStatus;
  institution_name?: string | null;
  position_or_major?: string | null;
  income_range?: string | null;
  is_major_aligned?: boolean | null;
  waiting_period_months?: number | null;
  academic_year_id?: number | null;
  notes?: string | null;
}

// Backend wajibkan institution_name untuk status berikut
export const CAREER_STATUSES_REQUIRING_INSTITUTION: AlumniCareerStatus[] = ['Employed', 'HigherEducation', 'Entrepreneur'];

// income_range berupa teks bebas (maks 50) di backend; frontend menyediakan pilihan umum agar data seragam
export const INCOME_RANGE_OPTIONS: string[] = [
  '< Rp1 juta',
  'Rp1 - 3 juta',
  'Rp3 - 5 juta',
  'Rp5 - 10 juta',
  '> Rp10 juta',
];
