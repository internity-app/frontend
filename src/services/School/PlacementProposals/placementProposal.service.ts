import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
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
    const response = await api.post<ApiResponse<PlacementProposal>>('v1/school/placement-proposals', payload);
    return response.data;
  },

  uploadLetter: async (id: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post<ApiResponse<PlacementProposal>>(`v1/school/placement-proposals/${id}/letter`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  generateLetter: async (id: number, templateId: number) => {
    const response = await api.post<ApiResponse<PlacementProposal>>(`v1/school/placement-proposals/${id}/generate-letter`, { template_id: templateId });
    return response.data;
  },

  updateDisposition: async (studentEntryId: number, payload: ProposalDispositionPayload) => {
    const response = await api.patch<ApiResponse<ProposalStudent>>(`v1/school/placement-proposals/students/${studentEntryId}/disposition`, payload);
    return response.data;
  },
};
