import { api } from "@/lib/api";
import { FollowUp, StoreFollowUpPayload, UpdateFollowUpPayload, QueryParams, PaginatedMeta } from "@/types";

export const followUpService = {
  getSchoolFollowUps: async (params?: QueryParams) => {
    return await api.get<{ data: FollowUp[]; meta?: PaginatedMeta }>("/v1/school/follow-ups", { params });
  },

  getSchoolFollowUpById: async (id: number | string) => {
    return await api.get<FollowUp>(`/v1/school/follow-ups/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createSchoolFollowUp: async (data: StoreFollowUpPayload) => {
    return await api.post<FollowUp>("/v1/school/follow-ups", data);
  },

  updateSchoolFollowUp: async (id: number | string, data: UpdateFollowUpPayload) => {
    return await api.put<FollowUp>(`/v1/school/follow-ups/${id}`, data);
  },

  deleteSchoolFollowUp: async (id: number | string) => {
    return await api.delete<{ message?: string; data?: void }>(`/v1/school/follow-ups/${id}`);
  },
};
