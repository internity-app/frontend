import type { FileAttachment } from '@/types/api';

export const CERTIFICATE_TEMPLATE_FIELDS = [
  'student_name', 'nisn', 'birth_place', 'birth_date', 'birth_place_date',
  'school_name', 'company_name', 'major_name', 'skill_program_name', 'academic_year',
  'start_date', 'end_date', 'certificate_number', 'verification_code',
  'final_score', 'final_score_words', 'predicate', 'issue_city', 'issue_date',
  'signatory_role_label', 'company_supervisor_name', 'company_supervisor_signature',
  'headmaster_name', 'headmaster_nip', 'headmaster_signature', 'verification_qr',
] as const;
export const CERTIFICATE_DYNAMIC_IMAGE_FIELDS = [
  'company_supervisor_signature',
  'headmaster_signature',
] as const;
export const CERTIFICATE_TEXT_DECORATIONS = ['none', 'underline'] as const;
export const CERTIFICATE_FONT_WEIGHTS = ['normal', 'bold', 'semibold'] as const;
export const CERTIFICATE_FONT_FAMILIES = ['serif', 'sans-serif', 'monospace', 'times', 'arial', 'georgia', 'helvetica', 'inter', 'poppins'] as const;
export const CERTIFICATE_LEGACY_FONT_FAMILIES: readonly string[] = ['georgia', 'helvetica', 'inter', 'poppins'];
export const CERTIFICATE_TEXT_ALIGNS = ['left', 'center', 'right'] as const;
export const CERTIFICATE_ELEMENT_TYPES = ['text', 'qr_code', 'image'] as const;

export const CERTIFICATE_DEFAULTS = {
  font_size: 24,
  font_weight: 'normal',
  font_family: 'sans-serif',
  text_align: 'left',
  color: '#000000',
  object_size: 120,
} as const;

export const CERTIFICATE_PAPER_SIZES = ['A4', 'F4', 'Letter', 'A5', 'Legal'] as const;
export const CERTIFICATE_ORIENTATIONS = ['portrait', 'landscape'] as const;

export type CertificatePaperSize = typeof CERTIFICATE_PAPER_SIZES[number];
export type CertificateOrientation = typeof CERTIFICATE_ORIENTATIONS[number];

const PAPER_MM: Record<CertificatePaperSize, [number, number]> = {
  A4: [210, 297],
  F4: [215, 330],
  Letter: [215.9, 279.4],
  A5: [148, 210],
  Legal: [215.9, 355.6],
};

const CANVAS_LONG_SIDE_PX = 1754;

export const canvasForPaper = (paper: CertificatePaperSize, orientation: CertificateOrientation) => {
  const [width, height] = PAPER_MM[paper];
  const shortSide = Math.round((CANVAS_LONG_SIDE_PX * Math.min(width, height)) / Math.max(width, height));
  return orientation === 'landscape'
    ? { width: CANVAS_LONG_SIDE_PX, height: shortSide }
    : { width: shortSide, height: CANVAS_LONG_SIDE_PX };
};

export const paperRatio = (paper: CertificatePaperSize, orientation: CertificateOrientation) => {
  const { width, height } = canvasForPaper(paper, orientation);
  return width / height;
};

export const CERTIFICATE_DEFAULT_PAPER: CertificatePaperSize = 'A4';
export const CERTIFICATE_DEFAULT_ORIENTATION: CertificateOrientation = 'landscape';

export const CERTIFICATE_ROTATION_LIMIT = 360;

export type CertificateTemplateField = typeof CERTIFICATE_TEMPLATE_FIELDS[number];
type CertificateElementType = typeof CERTIFICATE_ELEMENT_TYPES[number];

export interface LayoutElement {
  field?: CertificateTemplateField | null;
  text?: string | null;
  x: number;
  y: number;
  font_size?: number | null;
  font_weight?: typeof CERTIFICATE_FONT_WEIGHTS[number] | null;
  font_family?: typeof CERTIFICATE_FONT_FAMILIES[number] | null;
  color?: string | null;
  text_align?: typeof CERTIFICATE_TEXT_ALIGNS[number] | null;
  text_decoration?: typeof CERTIFICATE_TEXT_DECORATIONS[number] | null;
  max_width?: number | null;
  width?: number | null;
  height?: number | null;
  rotation?: number | null;
  type?: CertificateElementType | null;
  image_file?: File | null;
  image_file_id?: number | null;
  image_preview?: string | null;
}

export const isDynamicImageField = (field: CertificateTemplateField | null | undefined): boolean =>
  !!field && (CERTIFICATE_DYNAMIC_IMAGE_FIELDS as readonly string[]).includes(field);

export const hasElementImage = (element: Pick<LayoutElement, 'image_file' | 'image_file_id' | 'field'>) =>
  !!element.image_file || !!element.image_file_id || isDynamicImageField(element.field);

export const elementTypeForField = (field: CertificateTemplateField | null | undefined): CertificateElementType => {
  if (field === 'verification_qr') return 'qr_code';
  if (isDynamicImageField(field)) return 'image';
  return 'text';
};

export const normalizeElement = (element: LayoutElement): LayoutElement => {
  if (element.type) return element;
  if (hasElementImage(element)) return { ...element, type: 'image' };
  return { ...element, type: element.text ? 'text' : elementTypeForField(element.field) };
};

export type LayoutElementResponse = Omit<LayoutElement, 'image_file' | 'image_preview'> & { image_file?: FileAttachment | null };

export interface CertificateTemplate {
  id: number;
  school_id: number;
  title: string;
  description: string | null;
  background_file_id: number | null;
  canvas_width: number;
  canvas_height: number;
  paper_size: CertificatePaperSize;
  orientation: CertificateOrientation;
  layout_elements: LayoutElementResponse[];
  is_active: boolean;
  background_file: FileAttachment | null;
  created_by_user: { id: number; full_name: string | null } | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface CertificateTemplateOption {
  id: number;
  title: string;
  is_active: boolean;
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
  paper_size: CertificatePaperSize;
  orientation: CertificateOrientation;
  layout_elements: LayoutElement[];
  is_active?: boolean;
}
