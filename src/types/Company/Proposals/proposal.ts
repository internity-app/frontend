import type { PlacementProposal, ProposalDecision, ProposalStatus } from '@/types/School/PlacementProposals/placementProposal';

export const COMPANY_PROPOSAL_STATUS_OPTIONS: ProposalStatus[] = ['Received', 'Processed'];

export interface CompanyProposal extends PlacementProposal {
  school: { id: number; name: string } | null;
}

export interface CompanyProposalFilters {
  page?: number;
  per_page?: number;
  internship_period_id?: number;
  status?: ProposalStatus;
}

export interface CompanyProposalFilterOptions {
  internship_periods: Array<{ id: number; name: string; is_active?: boolean }>;
}

export interface CompanyProposalResponseItem {
  application_student_id: number;
  status: ProposalDecision;
  notes?: string | null;
}

export interface RespondCompanyProposalPayload {
  responses: CompanyProposalResponseItem[];
  reply_letter_file?: File | null;
}
