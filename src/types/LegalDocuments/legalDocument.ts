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
  created_at: string;
  updated_at: string;
}
