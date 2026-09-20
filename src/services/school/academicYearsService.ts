import { api } from "@/lib/api";
import { AcademicYear, AcademicYearPayload, PaginatedMeta, QueryParams } from "@/types";

export const academicYearsService = {
  getAcademicYears: async (params?: QueryParams) => {
    const res = await api.get<{ data: AcademicYear[]; meta?: PaginatedMeta }>("/v1/school/academic-years", { params });
    return res;
  },

  getAcademicYearById: async (id: number | string) => {
    return await api.get<AcademicYear>(`/v1/school/academic-years/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createAcademicYear: async (data: AcademicYearPayload) => {
    return await api.post<AcademicYear>("/v1/school/academic-years", data);
  },

  updateAcademicYear: async (id: number | string, data: AcademicYearPayload) => {
    return await api.put<AcademicYear>(`/v1/school/academic-years/${id}`, data);
  },

  deleteAcademicYear: async (id: number | string) => {
    return await api.delete<void>(`/v1/school/academic-years/${id}`);
  },

};
