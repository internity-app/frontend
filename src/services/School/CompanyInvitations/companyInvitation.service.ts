import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse, BulkResult } from '@/types/api';
import type {
  BulkCompanyInvitationsPayload,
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

  bulkResendInvitations: async (payload: BulkCompanyInvitationsPayload) => {
    const response = await api.post<ApiResponse<BulkResult>>('v1/school/companies/invitations/bulk-resend', payload);
    return response.data;
  },

  bulkCancelInvitations: async (payload: BulkCompanyInvitationsPayload) => {
    const response = await api.post<ApiResponse<BulkResult>>('v1/school/companies/invitations/bulk-cancel', payload);
    return response.data;
  },
};
