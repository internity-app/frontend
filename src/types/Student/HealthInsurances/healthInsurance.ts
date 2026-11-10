export type HealthInsuranceType = 'BPJS' | 'Private' | 'Other';

export const HEALTH_INSURANCE_TYPE_OPTIONS: HealthInsuranceType[] = ['BPJS', 'Private', 'Other'];

export const HEALTH_INSURANCE_TYPE_BADGE: Record<HealthInsuranceType, 'success' | 'teal' | 'outline'> = {
  BPJS: 'success',
  Private: 'teal',
  Other: 'outline',
};

/**
 * `student_name` dan `class_name` null bila relasinya tidak dimuat backend; keduanya terisi pada daftar sisi sekolah.
 */
export interface HealthInsurance {
  id: number;
  student_id: number;
  student_name: string | null;
  class_name: string | null;
  insurance_type: HealthInsuranceType;
  provider_name: string | null;
  card_number: string;
  coverage_class: string | null;
  valid_until: string | null;
  notes: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface HealthInsuranceFilters {
  page?: number;
  per_page?: number;
}

export interface HealthInsurancePayload {
  insurance_type: HealthInsuranceType;
  provider_name?: string | null;
  card_number: string;
  coverage_class?: string | null;
  valid_until?: string | null;
  notes?: string | null;
}

export type UpdateHealthInsurancePayload = Partial<HealthInsurancePayload>;

/** Nama resmi penyelenggara, bukan teks tampilan, jadi tidak diterjemahkan. */
export const HEALTH_INSURANCE_BPJS_PROVIDER = 'BPJS Kesehatan';

export const HEALTH_INSURANCE_PROVIDER_MAX = 100;
export const HEALTH_INSURANCE_CARD_NUMBER_MAX = 50;
export const HEALTH_INSURANCE_COVERAGE_CLASS_MAX = 20;
export const HEALTH_INSURANCE_NOTES_MAX = 500;
