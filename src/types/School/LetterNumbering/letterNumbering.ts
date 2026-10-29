/** Mengikuti enum LetterDocumentType dan CounterResetPeriod di backend. */
export const LETTER_DOCUMENT_TYPES = ['mou', 'proposal', 'certificate'] as const;
export const COUNTER_RESET_PERIODS = ['annual', 'monthly', 'academic_year', 'never'] as const;

export type LetterDocumentType = typeof LETTER_DOCUMENT_TYPES[number];
export type CounterResetPeriod = typeof COUNTER_RESET_PERIODS[number];

/** Mengikuti StoreLetterNumberingFormatRequest: counter_padding min:1 max:10. */
export const COUNTER_PADDING_MIN = 1;
export const COUNTER_PADDING_MAX = 10;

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

export interface LetterNumberingPreview {
  preview: string;
  system_variables: string[];
  custom_variables: string[];
  missing_variables: string[];
}
