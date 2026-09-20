import { api } from "@/lib/api";
import { PaginatedMeta, QueryParams, InternshipPeriod, InternshipPeriodPayload } from "@/types";

export const internshipPeriodsService = {
  getInternshipPeriods: async (params?: QueryParams) => {
    return await api.get<{ data: InternshipPeriod[]; meta?: PaginatedMeta }>("/v1/school/internship-periods", { params });
  },

  getInternshipPeriodById: async (id: number | string) => {
    return await api.get<InternshipPeriod>(`/v1/school/internship-periods/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createInternshipPeriod: async (data: InternshipPeriodPayload) => {
    return await api.post<InternshipPeriod>("/v1/school/internship-periods", data);
  },

  updateInternshipPeriod: async (id: number | string, data: InternshipPeriodPayload) => {
    return await api.put<InternshipPeriod>(`/v1/school/internship-periods/${id}`, data);
  },

  deleteInternshipPeriod: async (id: number | string) => {
    return await api.delete<void>(`/v1/school/internship-periods/${id}`);
  },

};
