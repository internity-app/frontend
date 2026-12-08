import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { CompanyProposal, CompanyProposalFilterOptions, CompanyProposalFilters, RespondCompanyProposalPayload } from '@/types/Company/Proposals/proposal';

export const CompanyProposalService = {
  getProposals: async (filters: CompanyProposalFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<CompanyProposal>>>('v1/company/placement-proposals', { params: filters });
    return response.data;
  },

  getFilterOptions: async () => {
    const response = await api.get<ApiResponse<CompanyProposalFilterOptions>>('v1/company/placement-proposals/filter-options');
    return response.data;
  },

  getProposalById: async (id: number) => {
    const response = await api.get<ApiResponse<CompanyProposal>>(`v1/company/placement-proposals/${id}`);
    return response.data;
  },

  respond: async (id: number, payload: RespondCompanyProposalPayload) => {
    const formData = new FormData();
    payload.responses.forEach((item, index) => {
      formData.append(`responses[${index}][application_student_id]`, String(item.application_student_id));
      formData.append(`responses[${index}][status]`, item.status);
      if (item.notes) formData.append(`responses[${index}][notes]`, item.notes);
    });
    if (payload.reply_letter_file) formData.append('reply_letter_file', payload.reply_letter_file);
    const response = await api.post<ApiResponse<CompanyProposal>>(`v1/company/placement-proposals/${id}/respond`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
};
