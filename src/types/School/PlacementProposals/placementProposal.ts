import type { BadgeVariants } from '@/components/ui/badge';
import type { FileAttachment } from '@/types/api';

export type ProposalStatus = 'Submitted' | 'Received' | 'Rejected' | 'Processed' | 'Cancelled';
export type ProposalDispositionStatus = 'Pending' | 'Accepted' | 'Rejected';
export type ProposalDecision = Exclude<ProposalDispositionStatus, 'Pending'>;

export const PROPOSAL_STATUS_OPTIONS: ProposalStatus[] = ['Submitted', 'Received', 'Rejected', 'Processed'];

export const PROPOSAL_STATUS_VARIANTS: Record<ProposalStatus, BadgeVariants['variant']> = {
  Submitted: 'warning',
  Received: 'teal',
  Rejected: 'destructive',
  Processed: 'success',
  Cancelled: 'destructive',
};

export const PROPOSAL_DISPOSITION_VARIANTS: Record<ProposalDispositionStatus, BadgeVariants['variant']> = {
  Pending: 'warning',
  Accepted: 'success',
  Rejected: 'destructive',
};

export type ProposalReplyLetterStatus = 'attached' | 'pending';
export type ProposalAnswerSource = 'company' | 'school';

export interface ProposalStudent {
  id: number;
  student_id: number;
  disposition_status: ProposalDispositionStatus;
  disposition_notes: string | null;
  internship_placement_id: number | null;
  verified_at: string | null;
  company_response_status: ProposalDecision | null;
  company_response_notes: string | null;
  company_responded_at: string | null;
  answer_source: ProposalAnswerSource | null;
  student: {
    id: number;
    student_number: string | null;
    full_name: string | null;
    class: { id: number; name: string } | null;
  } | null;
}

export interface PlacementProposal {
  id: number;
  internship_period_id: number;
  company_id: number;
  proposal_number: string | null;
  notes: string | null;
  status: ProposalStatus;
  application_file_id: number | null;
  rejection_reason: string | null;
  reviewed_at: string | null;
  reviewer: { id: number; full_name: string | null } | null;
  created_at: string;
  internship_period: { id: number; name: string } | null;
  company: { id: number; name: string; email: string | null; website: string | null } | null;
  company_branch: { id: number; name: string; address: string | null } | null;
  major: { id: number; name: string } | null;
  application_file: FileAttachment | null;
  reply_letter_file: FileAttachment | null;
  reply_letter_status: ProposalReplyLetterStatus | null;
  sent_to_company_at: string | null;
  proposer: { id: number; full_name: string | null } | null;
  application_students: ProposalStudent[];
}

export interface PlacementProposalFilters {
  page?: number;
  per_page?: number;
  search?: string;
  status?: ProposalStatus;
  company_id?: number;
  internship_period_id?: number;
  major_id?: number;
  sent_to_company?: boolean;
}

export interface CreatePlacementProposalPayload {
  internship_period_id: number;
  company_id: number;
  company_branch_id?: number | null;
  major_id?: number | null;
  student_ids: number[];
  proposal_number?: string | null;
  notes?: string | null;
  letter_file?: File | null;
}

export interface BulkPlacementProposalMapping {
  company_id: number;
  company_branch_id?: number | null;
  major_id?: number | null;
  notes?: string | null;
  student_ids: number[];
}

export interface BulkPlacementProposalPayload {
  internship_period_id: number;
  notes?: string | null;
  mappings: BulkPlacementProposalMapping[];
}

export interface ProposalDispositionPayload {
  status: ProposalDecision;
  notes?: string | null;
  school_supervisor_id?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  reply_letter_file?: File | null;
}
