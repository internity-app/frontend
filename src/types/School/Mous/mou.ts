import type { BadgeVariants } from '@/components/ui/badge';
import type { FileAttachment } from '@/types/api';
import type { DocumentTemplateType } from '@/types/School/DocumentTemplates/documentTemplate';

export type MouStatus = 'draft' | 'in_review' | 'approved' | 'rejected' | 'expired';

export const MOU_STATUS_OPTIONS: MouStatus[] = ['draft', 'in_review', 'approved', 'rejected', 'expired'];

export const MOU_STATUS_VARIANTS: Record<MouStatus, BadgeVariants['variant']> = {
  draft: 'secondary',
  in_review: 'warning',
  approved: 'success',
  rejected: 'destructive',
  expired: 'secondary',
};

export interface Mou {
  id: number;
  school_id: number;
  company_id: number;
  company: { id: number; name: string; email: string | null; website: string | null } | null;
  template_id: number | null;
  template: { id: number; title: string; type: DocumentTemplateType } | null;
  mou_number: string;
  title: string;
  status: MouStatus;
  starts_at: string | null;
  ends_at: string | null;
  is_external_upload: boolean;
  custom_values: Record<string, string>;
  rejection_reason: string | null;
  pdf_file_id: number | null;
  pdf_file: FileAttachment | null;
  drafted_by_user: { id: number; full_name: string | null } | null;
  approved_by_user: { id: number; full_name: string | null } | null;
  approved_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface MouFilters {
  page?: number;
  per_page?: number;
  search?: string;
  status?: MouStatus;
  company_id?: number;
}

export interface MouPayload {
  company_id: number;
  template_id?: number | null;
  mou_number: string;
  title: string;
  starts_at: string;
  ends_at: string;
  custom_values?: Record<string, string>;
}

export interface ExternalMouPayload {
  company_id: number;
  mou_number: string;
  title: string;
  starts_at: string;
  ends_at: string;
  file: File;
  notes?: string | null;
}

export interface RejectMouPayload {
  rejection_reason: string;
}
