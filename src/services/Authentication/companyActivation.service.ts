import api from '@/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type {
  ActivateCompanyPayload,
  ActivateCompanyResult,
  CompanyInvitationInfo,
} from '@/types/Authentication/companyActivation';

export const CompanyActivationService = {
  // Endpoint publik: token undangan dikirim lewat email ke perusahaan
  verifyInvitation: async (token: string) => {
    const response = await api.get<ApiResponse<CompanyInvitationInfo>>(`v1/auth/invitations/${encodeURIComponent(token)}/verify`);
    return response.data;
  },

  activateCompany: async (token: string, payload: ActivateCompanyPayload) => {
    const response = await api.post<ApiResponse<ActivateCompanyResult>>(`v1/auth/invitations/${encodeURIComponent(token)}/activate`, payload);
    return response.data;
  },
};
