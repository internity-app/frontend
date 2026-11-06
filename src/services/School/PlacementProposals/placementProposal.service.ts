import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  BulkPlacementProposalPayload,
  CreatePlacementProposalPayload,
  PlacementProposal,
  PlacementProposalFilters,
  ProposalDispositionPayload,
  ProposalStudent,
} from '@/types/School/PlacementProposals/placementProposal';

export const PlacementProposalService = {
  getProposals: async (params?: PlacementProposalFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<PlacementProposal>>>('v1/school/placement-proposals', { params });
    return response.data;
  },

  getProposalById: async (id: number) => {
    const response = await api.get<ApiResponse<PlacementProposal>>(`v1/school/placement-proposals/${id}`);
    return response.data;
  },

  createProposal: async (payload: CreatePlacementProposalPayload) => {
    const formData = new FormData();
    formData.append('internship_period_id', String(payload.internship_period_id));
    formData.append('company_id', String(payload.company_id));
    if (payload.company_branch_id) formData.append('company_branch_id', String(payload.company_branch_id));
    if (payload.major_id) formData.append('major_id', String(payload.major_id));
    if (payload.proposal_number) formData.append('proposal_number', payload.proposal_number);
    if (payload.notes) formData.append('notes', payload.notes);
    if (payload.letter_file) formData.append('letter_file', payload.letter_file);
    payload.student_ids.forEach((id) => formData.append('student_ids[]', String(id)));
    const response = await api.post<ApiResponse<PlacementProposal>>('v1/school/placement-proposals', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  createBulkProposals: async (payload: BulkPlacementProposalPayload) => {
    const response = await api.post<ApiResponse<PlacementProposal[]>>('v1/school/placement-proposals/bulk', payload);
    return response.data;
  },

  receiveProposal: async (id: number, proposalNumber: string | null) => {
    const response = await api.post<ApiResponse<PlacementProposal>>(`v1/school/placement-proposals/${id}/receive`, { proposal_number: proposalNumber });
    return response.data;
  },

  rejectProposal: async (id: number, reason: string) => {
    const response = await api.post<ApiResponse<PlacementProposal>>(`v1/school/placement-proposals/${id}/reject`, { reason });
    return response.data;
  },

  uploadLetter: async (id: number, file: File) => {
    const formData = new FormData();
    formData.append('letter_file', file);
    const response = await api.post<ApiResponse<PlacementProposal>>(`v1/school/placement-proposals/${id}/letter`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  updateDisposition: async (studentEntryId: number, payload: ProposalDispositionPayload) => {
    const response = await api.patch<ApiResponse<ProposalStudent>>(`v1/school/placement-proposals/students/${studentEntryId}/disposition`, payload);
    return response.data;
  },
};
