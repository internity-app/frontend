import type { FileAttachment } from '@/types/api';

export type DocumentTemplateType = 'mou' | 'proposal' | 'letterhead';

export const DOCUMENT_TEMPLATE_TYPE_OPTIONS: DocumentTemplateType[] = ['mou', 'proposal', 'letterhead'];

/** Variabel yang diisi otomatis backend saat PDF dibuat (MouAgreementService, PlacementProposalService, pdf/components/header). */
export const DOCUMENT_TEMPLATE_BUILTIN_VARIABLES: Record<DocumentTemplateType, string[]> = {
  mou: ['mou_number', 'title', 'starts_at', 'ends_at', 'school_name', 'company_name', 'approver_name', 'approver_nip'],
  proposal: ['proposal_number', 'school_name', 'company_name', 'company_address', 'student_table', 'proposal_date', 'proposer_name'],
  letterhead: ['school_name', 'school_address', 'school_npsn'],
};

/** Mengikuti StoreDocumentTemplateRequest di backend: header_file mimes:png,jpg,jpeg,svg, max:5120 (KB). */
export const DOCUMENT_HEADER_EXTENSIONS = ['png', 'jpg', 'jpeg', 'svg'];
export const DOCUMENT_HEADER_MAX_SIZE = 5120 * 1024;

/** Mengikuti UploadDocumentTemplateMediaRequest di backend: mimes:png,jpg,jpeg,svg,webp, max:3072 (KB). */
export const DOCUMENT_MEDIA_MIME_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'];
export const DOCUMENT_MEDIA_MAX_SIZE = 3072 * 1024;

export interface DocumentTemplateMedia {
  id: number;
  url: string;
  file_name: string;
  mime_type: string;
  file_size: number;
}

export interface DocumentTemplate {
  id: number;
  school_id: number;
  title: string;
  type: DocumentTemplateType;
  description: string | null;
  content: string;
  available_variables: string[];
  is_active: boolean;
  header_file_id: number | null;
  header_file: FileAttachment | null;
  created_by_user: { id: number; full_name: string | null } | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface DocumentTemplateFilters {
  page?: number;
  per_page?: number;
  search?: string;
  type?: DocumentTemplateType;
  is_active?: boolean;
}

export interface DocumentTemplatePayload {
  type: DocumentTemplateType;
  title: string;
  description?: string | null;
  content: string;
  available_variables?: string[];
  header_file?: File;
  is_active?: boolean;
}
