import type { FileAttachment } from '@/types/api';

export const CERTIFICATE_TEMPLATE_FIELDS = [
  'student_name', 'nisn', 'school_name', 'company_name', 'major_name',
  'certificate_number', 'final_score', 'predicate', 'issue_date', 'verification_qr',
] as const;
export const CERTIFICATE_FONT_WEIGHTS = ['normal', 'bold', 'semibold'] as const;
export const CERTIFICATE_FONT_FAMILIES = ['serif', 'sans-serif', 'monospace', 'times', 'arial', 'georgia', 'helvetica'] as const;
/** Dirender sama dengan serif atau sans-serif di PDF (arial dan georgia menjadi Times), jadi tidak ditawarkan lagi untuk template baru. */
export const CERTIFICATE_LEGACY_FONT_FAMILIES: readonly string[] = ['times', 'arial', 'georgia', 'helvetica'];
export const CERTIFICATE_TEXT_ALIGNS = ['left', 'center', 'right'] as const;
export const CERTIFICATE_ELEMENT_TYPES = ['text', 'qr_code'] as const;

/** Nilai yang dipakai pdf/canvas_certificate di backend saat properti elemen dikosongkan. */
export const CERTIFICATE_DEFAULTS = {
  font_size: 24,
  font_weight: 'normal',
  font_family: 'sans-serif',
  text_align: 'left',
  color: '#000000',
} as const;

/** PDF sertifikat dicetak di A4 landscape (rasio 1,414), jadi kanvas bawaan memakai rasio yang sama agar latar tidak melar. */
export const CERTIFICATE_DEFAULT_CANVAS = { width: 1754, height: 1240 };

/** Mengikuti StoreCertificateTemplateRequest di backend. */
export const CERTIFICATE_BACKGROUND_EXTENSIONS = ['png', 'jpg', 'jpeg'];
export const CERTIFICATE_BACKGROUND_MAX_SIZE = 10240 * 1024;

export type CertificateTemplateField = typeof CERTIFICATE_TEMPLATE_FIELDS[number];

export interface LayoutElement {
  /** Wajib bila `text` kosong; `text` (maks 500) didahulukan oleh backend saat PDF dibuat. */
  field?: CertificateTemplateField | null;
  text?: string | null;
  x: number;
  y: number;
  font_size?: number | null;
  font_weight?: typeof CERTIFICATE_FONT_WEIGHTS[number] | null;
  font_family?: typeof CERTIFICATE_FONT_FAMILIES[number] | null;
  color?: string | null;
  text_align?: typeof CERTIFICATE_TEXT_ALIGNS[number] | null;
  max_width?: number | null;
  width?: number | null;
  height?: number | null;
  type?: typeof CERTIFICATE_ELEMENT_TYPES[number] | null;
}

export interface CertificateTemplate {
  id: number;
  school_id: number;
  title: string;
  description: string | null;
  background_file_id: number | null;
  canvas_width: number;
  canvas_height: number;
  layout_elements: LayoutElement[];
  is_active: boolean;
  background_file: FileAttachment | null;
  created_by_user: { id: number; full_name: string | null } | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface CertificateTemplateFilters {
  page?: number;
  per_page?: number;
  search?: string;
  is_active?: boolean;
}

export interface CertificateTemplatePayload {
  title: string;
  description?: string | null;
  background_file?: File;
  canvas_width: number;
  canvas_height: number;
  layout_elements: LayoutElement[];
  is_active?: boolean;
}
