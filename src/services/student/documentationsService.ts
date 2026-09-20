import { api } from "@/lib/api";
import { QueryParams, PaginatedResponse } from "@/types";
import { Documentation } from "@/types";

export const documentationsService = {
  getPaginatedDocumentations: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<Documentation>>(`/v1/student/documentations`, { params });
  },

  getDocumentationById: async (id: number | string) => {
    return await api.get<Documentation>(`/v1/student/documentations/${id}`, {
      headers: { "X-Show-Toast-On-Error": "true" },
    });
  },

  createDocumentation: async (data: FormData) => {
    return await api.post<Documentation>("/v1/student/documentations", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  updateDocumentation: async (id: number | string, data: FormData) => {
    data.append("_method", "PUT");
    return await api.post<Documentation>(`/v1/student/documentations/${id}`, data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  deleteDocumentation: async (id: number | string) => {
    return await api.delete<null>(`/v1/student/documentations/${id}`);
  },
};
