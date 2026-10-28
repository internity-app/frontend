import type { BadgeVariants } from '@/components/ui/badge';

export type ProposalStatus = 'Submitted' | 'Processed' | 'Cancelled';
export type ProposalDispositionStatus = 'Pending' | 'Accepted' | 'Rejected';
export type ProposalDecision = Exclude<ProposalDispositionStatus, 'Pending'>;

export const PROPOSAL_STATUS_OPTIONS: ProposalStatus[] = ['Submitted', 'Processed', 'Cancelled'];

export const PROPOSAL_STATUS_VARIANTS: Record<ProposalStatus, BadgeVariants['variant']> = {
  Submitted: 'warning',
  Processed: 'success',
  Cancelled: 'destructive',
};

export const PROPOSAL_DISPOSITION_VARIANTS: Record<ProposalDispositionStatus, BadgeVariants['variant']> = {
  Pending: 'warning',
  Accepted: 'success',
  Rejected: 'destructive',
};

export interface ProposalStudent {
  id: number;
  student_id: number;
  disposition_status: ProposalDispositionStatus;
  disposition_notes: string | null;
  internship_placement_id: number | null;
  verified_at: string | null;
  student: {
    id: number;
    student_number: string | null;
    user: { full_name: string | null } | null;
    class: { name: string; major_id: number | null } | null;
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
  created_at: string;
  internship_period: { id: number; name: string } | null;
  company: { id: number; name: string } | null;
  company_branch: { id: number; name: string } | null;
  major: { id: number; name: string } | null;
  application_file: { id: number; original_name: string } | null;
  template_id: number | null;
  template: { id: number; title: string } | null;
  proposer: { id: number; full_name: string | null } | null;
  application_students: ProposalStudent[];
}

/**
 * Backend mengembalikan paginator Laravel apa adanya (tanpa `meta`).
 */
export interface PlacementProposalPage {
  data: PlacementProposal[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface PlacementProposalFilters {
  page?: number;
  per_page?: number;
  search?: string;
  status?: ProposalStatus;
  company_id?: number;
  internship_period_id?: number;
  major_id?: number;
}

export interface CreatePlacementProposalPayload {
  internship_period_id: number;
  company_id: number;
  company_branch_id?: number | null;
  major_id?: number | null;
  student_ids: number[];
  proposal_number?: string | null;
  notes?: string | null;
}

export interface ProposalDispositionPayload {
  status: ProposalDecision;
  notes?: string | null;
  school_supervisor_id?: number | null;
  school_assessment_template_id?: number | null;
  default_work_schedule_id?: number | null;
  start_date?: string | null;
  end_date?: string | null;
}
