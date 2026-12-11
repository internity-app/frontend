import type { BadgeVariants } from '@/components/ui/badge';
import type { FileAttachment } from '@/types/api';

export type MouStatus = 'draft' | 'in_review' | 'approved' | 'rejected' | 'expired' | 'superseded';

export const MOU_STATUS_OPTIONS: MouStatus[] = ['draft', 'in_review', 'approved', 'rejected', 'expired', 'superseded'];

export const MOU_STATUS_VARIANTS: Record<MouStatus, BadgeVariants['variant']> = {
  draft: 'navyOutline',
  in_review: 'warning',
  approved: 'success',
  rejected: 'destructive',
  expired: 'destructiveSoft',
  superseded: 'outline',
};

export interface Mou {
  id: number;
  school_id: number;
  company_id: number;
  company: { id: number; name: string; email: string | null; website: string | null } | null;
  mou_number: string;
  title: string;
  status: MouStatus;
  starts_at: string | null;
  ends_at: string | null;
  rejection_reason: string | null;
  pdf_file_id: number | null;
  pdf_file: FileAttachment | null;
  drafted_by_user: { id: number; full_name: string | null } | null;
  approved_by_user: { id: number; full_name: string | null } | null;
  approved_at: string | null;
  superseded_by_mou_id: number | null;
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

export type MouSubmitAction = 'draft' | 'submit';

export interface MouPayload {
  company_id: number;
  mou_number: string;
  title: string;
  starts_at: string;
  ends_at: string;
  mou_file?: File | null;
}

export interface ApproveMouPayload {
  mou_file?: File | null;
}

export interface RejectMouPayload {
  rejection_reason: string;
}
