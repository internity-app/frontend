import type { FileAttachment } from '@/types/api';

export const CERTIFICATE_TEMPLATE_FIELDS = [
  'student_name', 'nisn', 'school_name', 'company_name', 'major_name',
  'certificate_number', 'final_score', 'predicate', 'issue_date', 'verification_qr',
] as const;
export const CERTIFICATE_FONT_WEIGHTS = ['normal', 'bold', 'semibold'] as const;
export const CERTIFICATE_FONT_FAMILIES = ['serif', 'sans-serif', 'monospace', 'times', 'arial', 'georgia', 'helvetica', 'inter', 'poppins'] as const;
/** Tampil sama dengan pilihan lain di PDF (georgia dan helvetica) atau jatuh ke DejaVu Sans karena tidak terpasang (inter dan poppins), jadi tidak ditawarkan untuk elemen baru. */
export const CERTIFICATE_LEGACY_FONT_FAMILIES: readonly string[] = ['georgia', 'helvetica', 'inter', 'poppins'];
export const CERTIFICATE_TEXT_ALIGNS = ['left', 'center', 'right'] as const;
export const CERTIFICATE_ELEMENT_TYPES = ['text', 'qr_code', 'image'] as const;

/** Nilai yang dipakai pdf/canvas_certificate di backend saat properti elemen dikosongkan. */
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

/** Ukuran fisik kertas dalam mm (potret), sama dengan PaperHelper di backend. */
const PAPER_MM: Record<CertificatePaperSize, [number, number]> = {
  A4: [210, 297],
  F4: [215, 330],
  Letter: [215.9, 279.4],
  A5: [148, 210],
  Legal: [215.9, 355.6],
};

const CANVAS_LONG_SIDE_PX = 1754;

/** Ukuran kanvas desain dengan perbandingan yang sama dengan kertas, supaya latar tidak melar di PDF. */
export const canvasForPaper = (paper: CertificatePaperSize, orientation: CertificateOrientation) => {
  const [width, height] = PAPER_MM[paper];
  const shortSide = Math.round((CANVAS_LONG_SIDE_PX * Math.min(width, height)) / Math.max(width, height));
  return orientation === 'landscape'
    ? { width: CANVAS_LONG_SIDE_PX, height: shortSide }
    : { width: shortSide, height: CANVAS_LONG_SIDE_PX };
};

/** Perbandingan lebar dan tinggi halaman untuk kertas dan orientasi tertentu. */
export const paperRatio = (paper: CertificatePaperSize, orientation: CertificateOrientation) => {
  const { width, height } = canvasForPaper(paper, orientation);
  return width / height;
};

export const CERTIFICATE_DEFAULT_PAPER: CertificatePaperSize = 'A4';
export const CERTIFICATE_DEFAULT_ORIENTATION: CertificateOrientation = 'landscape';

/** Mengikuti StoreCertificateTemplateRequest di backend. */
export const CERTIFICATE_BACKGROUND_EXTENSIONS = ['png', 'jpg', 'jpeg'];
export const CERTIFICATE_BACKGROUND_MAX_SIZE = 10240 * 1024;
export const CERTIFICATE_ROTATION_LIMIT = 360;
export const CERTIFICATE_IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg'];
export const CERTIFICATE_IMAGE_MAX_SIZE = 10240 * 1024;

export type CertificateTemplateField = typeof CERTIFICATE_TEMPLATE_FIELDS[number];
type CertificateElementType = typeof CERTIFICATE_ELEMENT_TYPES[number];

export interface LayoutElement {
  /** Wajib bila `text` dan gambar kosong; `text` (maks 500) didahulukan oleh backend saat PDF dibuat. */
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
  rotation?: number | null;
  /** Backend menggambar QR hanya untuk `qr_code` dan gambar hanya untuk `image`; selain itu dianggap teks. */
  type?: CertificateElementType | null;
  /** Unggahan baru (png/jpg, maks 10 MB). */
  image_file?: File | null;
  /** Gambar yang sudah tersimpan; respons backend tidak menyertakan URL pratinjaunya. */
  image_file_id?: number | null;
  /** Hanya untuk pratinjau di editor, tidak dikirim ke backend. */
  image_preview?: string | null;
}

export const hasElementImage = (element: Pick<LayoutElement, 'image_file' | 'image_file_id'>) => !!element.image_file || !!element.image_file_id;

/** Jenis elemen bagi `field`: QR verifikasi memakai `qr_code`, data lain berupa teks. */
export const elementTypeForField = (field: CertificateTemplateField | null | undefined): CertificateElementType => (field === 'verification_qr' ? 'qr_code' : 'text');

/** Template lama tidak menyimpan `type`, padahal backend kini mengenali QR dan gambar dari tipe itu. */
export const normalizeElement = (element: LayoutElement): LayoutElement => {
  if (element.type) return element;
  if (hasElementImage(element)) return { ...element, type: 'image' };
  return { ...element, type: element.text ? 'text' : elementTypeForField(element.field) };
};

/** Elemen dari respons: `image_file` berupa objek berkas tersimpan, bukan unggahan `File` seperti pada payload. */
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
