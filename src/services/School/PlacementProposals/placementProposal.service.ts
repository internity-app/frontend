import api from '@/lib/plugins/axios';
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

  receiveProposal: async (id: number, proposalNumber: string | null, letterFile: File | null) => {
    const formData = new FormData();
    if (proposalNumber) formData.append('proposal_number', proposalNumber);
    if (letterFile) formData.append('letter_file', letterFile);
    const response = await api.post<ApiResponse<PlacementProposal>>(`v1/school/placement-proposals/${id}/receive`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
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
    const formData = new FormData();
    formData.append('status', payload.status);
    if (payload.notes) formData.append('notes', payload.notes);
    if (payload.school_supervisor_id) formData.append('school_supervisor_id', String(payload.school_supervisor_id));
    if (payload.start_date) formData.append('start_date', payload.start_date);
    if (payload.end_date) formData.append('end_date', payload.end_date);
    const response = await api.post<ApiResponse<ProposalStudent>>(`v1/school/placement-proposals/students/${studentEntryId}/disposition`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  sendToCompany: async (id: number) => {
    const response = await api.post<ApiResponse<PlacementProposal>>(`v1/school/placement-proposals/${id}/send-to-company`);
    return response.data;
  },

  uploadReplyLetter: async (id: number, file: File) => {
    const formData = new FormData();
    formData.append('reply_letter_file', file);
    const response = await api.post<ApiResponse<PlacementProposal>>(`v1/school/placement-proposals/${id}/reply-letter`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
};
