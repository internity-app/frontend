import { api } from "@/lib/api";
import { PaginatedMeta, QueryParams, Student, Guardian, GuardianPayload } from "@/types";

export const guardiansService = {
  getGuardians: async (params?: QueryParams) => {
    return await api.get<{ data: Guardian[]; meta?: PaginatedMeta }>("/v1/school/guardians", { params });
  },

  getGuardianById: async (id: number | string) => {
    return await api.get<Guardian>(`/v1/school/guardians/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  getGuardianStudents: async (id: number | string) => {
    return await api.get<{ data: Student[] }>(`/v1/school/guardians/${id}/students`);
  },

  createGuardian: async (data: GuardianPayload) => {
    return await api.post<Guardian>("/v1/school/guardians", data);
  },

  updateGuardian: async (id: number | string, data: GuardianPayload) => {
    return await api.put<Guardian>(`/v1/school/guardians/${id}`, data);
  },

  deleteGuardian: async (id: number | string) => {
    return await api.delete(`/v1/school/guardians/${id}`);
  },

};
