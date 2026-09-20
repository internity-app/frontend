import { api } from "@/lib/api";
import { PaginatedMeta, QueryParams, Major, MajorPayload } from "@/types";

export const majorsService = {
  getMajors: async (params?: QueryParams) => {
    return await api.get<{ data: Major[]; meta?: PaginatedMeta }>("/v1/school/majors", { params });
  },

  getMajorById: async (id: number | string) => {
    return await api.get<Major>(`/v1/school/majors/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createMajor: async (data: MajorPayload) => {
    return await api.post<Major>("/v1/school/majors", data);
  },

  updateMajor: async (id: number | string, data: MajorPayload) => {
    return await api.put<Major>(`/v1/school/majors/${id}`, data);
  },

  deleteMajor: async (id: number | string) => {
    return await api.delete<void>(`/v1/school/majors/${id}`);
  },

};
