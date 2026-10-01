import { api } from "@/lib/api";
import { PaginatedResponse, QueryParams } from "@/types";

export interface CompanyInvitation {
  id: number;
  email: string;
  status: "pending" | "accepted" | "expired";
  expired_at: string;
  created_at: string;
}

export const companyInvitationsService = {
  getInvitations: async (params?: QueryParams & { school_id?: string | number }) => {
    return await api.get<PaginatedResponse<CompanyInvitation>>("/v1/school/companies/invitations", { params });
  },
  dispatchInvitations: async (invitationIds?: number[], schoolId?: string | number) => {
    const payload: { invitation_ids?: number[]; school_id?: number | string } = {};
    if (invitationIds && invitationIds.length > 0) payload.invitation_ids = invitationIds;
    if (schoolId) payload.school_id = schoolId;
    return await api.post("/v1/school/companies/invitations/dispatch", payload);
  },
  resendInvitation: async (id: number | string, schoolId?: string | number) => {
    return await api.post(`/v1/school/companies/invitations/${id}/resend`, { school_id: schoolId });
  }
};
