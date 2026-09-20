import { api } from "@/lib/api";
import { PaginatedMeta, QueryParams, ClassModel, ClassPayload } from "@/types";

export const classesService = {
  getClasses: async (params?: QueryParams) => {
    return await api.get<{ data: ClassModel[]; meta?: PaginatedMeta }>("/v1/school/classes", { params });
  },

  getClassById: async (id: number | string) => {
    return await api.get<ClassModel>(`/v1/school/classes/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createClass: async (data: ClassPayload) => {
    return await api.post<ClassModel>("/v1/school/classes", data);
  },

  updateClass: async (id: number | string, data: ClassPayload) => {
    return await api.put<ClassModel>(`/v1/school/classes/${id}`, data);
  },

  deleteClass: async (id: number | string) => {
    return await api.delete<void>(`/v1/school/classes/${id}`);
  },

};
