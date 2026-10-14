import type { User } from '@/types/Authentication/Auth';

export type LegalDocumentType = 'terms_and_conditions' | 'privacy_policy';

export interface LegalDocument {
  id: number;
  type: LegalDocumentType;
  version: string;
  title: string;
  content: string;
  content_hash?: string;
  is_published: boolean;
  published_at?: string;
  created_by_user_id: number;
  created_at: string;
  updated_at: string;
  author?: User;
}

export interface StoreLegalDocumentPayload {
  type: LegalDocumentType;
  version: string;
  title: string;
  content: string;
}

export interface UpdateLegalDocumentPayload extends Partial<StoreLegalDocumentPayload> {}

export interface LegalDocumentFilters {
  type?: LegalDocumentType | '';
  is_published?: boolean | string;
  page?: number;
  per_page?: number;
}
