export type DocumentTemplateType = 'mou' | 'proposal';

export const DOCUMENT_TEMPLATE_TYPE_OPTIONS: DocumentTemplateType[] = ['mou', 'proposal'];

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
  header_file: { id: number; file_name: string | null; url: string | null } | null;
  created_by_user: { id: number; name: string | null } | null;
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
  header_file_id?: number | null;
  is_active?: boolean;
}
