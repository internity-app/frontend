import { api } from "@/lib/api";
import { Guardian, CreateGuardianPayload, UpdateGuardianPayload, Student, PaginatedMeta, QueryParams } from "@/types";

export const guardianService = {
  getGuardians: async (params?: QueryParams) => {
    return await api.get<{ data: Guardian[]; meta?: PaginatedMeta }>("/v1/school/guardians", { params });
  },

  getGuardianById: async (id: number | string) => {
    return await api.get<{ data: Guardian }>(`/v1/school/guardians/${id}`);
  },

  getGuardianStudents: async (id: number | string) => {
    return await api.get<{ data: Student[] }>(`/v1/school/guardians/${id}/students`);
  },

  createGuardian: async (data: CreateGuardianPayload) => {
    return await api.post<{ data: Guardian }>("/v1/school/guardians", data);
  },

  updateGuardian: async (id: number | string, data: UpdateGuardianPayload) => {
    return await api.put<{ data: Guardian }>(`/v1/school/guardians/${id}`, data);
  },

  deleteGuardian: async (id: number | string) => {
    return await api.delete(`/v1/school/guardians/${id}`);
  },
};
