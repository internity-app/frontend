/** Mengikuti enum LetterDocumentType dan CounterResetPeriod di backend. */
export const LETTER_DOCUMENT_TYPES = ['mou', 'proposal', 'certificate'] as const;
export const COUNTER_RESET_PERIODS = ['annual', 'monthly', 'academic_year', 'never'] as const;

export type LetterDocumentType = typeof LETTER_DOCUMENT_TYPES[number];
export type CounterResetPeriod = typeof COUNTER_RESET_PERIODS[number];

/** Token bawaan LetterNumberingService::SYSTEM_VARIABLES; token lain dianggap variabel kustom. `counter:N` = counter dengan N digit. */
export const LETTER_NUMBERING_TOKENS = [
  { token: 'counter:4', key: 'counterPadded' },
  { token: 'counter', key: 'counter' },
  { token: 'school_code', key: 'schoolCode' },
  { token: 'school_name', key: 'schoolName' },
  { token: 'year', key: 'year' },
  { token: 'year_short', key: 'yearShort' },
  { token: 'month', key: 'month' },
  { token: 'month_roman', key: 'monthRoman' },
  { token: 'day', key: 'day' },
] as const;

export interface LetterNumberingFormat {
  id: number;
  school_id: number;
  document_type: string;
  name: string;
  format_pattern: string;
  counter_reset_period: CounterResetPeriod | string;
  current_counter: number;
  counter_padding: number;
  last_issued_date: string | null;
  is_active: boolean;
  available_variables: string[];
  created_by: { id: number; full_name: string | null } | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface LetterNumberingFormatFilters {
  page?: number;
  per_page?: number;
  search?: string;
  document_type?: LetterDocumentType;
  is_active?: boolean;
}

export interface LetterNumberingFormatPayload {
  document_type: LetterDocumentType;
  name: string;
  format_pattern: string;
  counter_reset_period?: CounterResetPeriod;
  current_counter?: number;
  counter_padding?: number;
  is_active?: boolean;
}

export interface LetterNumberingPreviewPayload {
  format_pattern: string;
  custom_values?: Record<string, string>;
  sample_counter?: number;
  reference_date?: string;
}

/** Mengikuti GenerateLetterNumberRequest: tiap panggilan menaikkan counter format aktif. */
export interface GenerateLetterNumberPayload {
  document_type: LetterDocumentType;
  custom_values?: Record<string, string>;
  reference_date?: string;
}

export interface GeneratedLetterNumber {
  letter_number: string;
}

export interface LetterNumberingPreview {
  preview: string;
  system_variables: string[];
  custom_variables: string[];
  missing_variables: string[];
}
