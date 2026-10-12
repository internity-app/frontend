import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  CompanyInvitation,
  CompanyInvitationFilters,
  DispatchCompanyInvitationsPayload,
  DispatchCompanyInvitationsResult,
} from '@/types/School/CompanyInvitations/companyInvitation';

export const CompanyInvitationService = {
  getInvitations: async (params?: CompanyInvitationFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<CompanyInvitation>>>('v1/school/companies/invitations', { params });
    return response.data;
  },

  dispatchInvitations: async (payload: DispatchCompanyInvitationsPayload) => {
    const response = await api.post<ApiResponse<DispatchCompanyInvitationsResult>>('v1/school/companies/invitations/dispatch', payload);
    return response.data;
  },

  resendInvitation: async (id: number) => {
    const response = await api.post<ApiResponse<CompanyInvitation>>(`v1/school/companies/invitations/${id}/resend`);
    return response.data;
  },

  cancelInvitation: async (id: number) => {
    const response = await api.post<ApiResponse<CompanyInvitation>>(`v1/school/companies/invitations/${id}/cancel`);
    return response.data;
  },
};
