import { api } from "@/lib/api";
import { CompanyCertificate, SchoolCertificate, PaginatedResponse, ApiResponse, QueryParams } from "@/types";

export const certificateService = {
  // Company Certificates
  getCompanyCertificates: async (params?: Record<string, unknown>) => {
    return await api.get<PaginatedResponse<CompanyCertificate>>("/v1/company/certificates", { params });
  },

  createCompanyCertificate: async (data: FormData) => {
    return await api.post<ApiResponse<CompanyCertificate>>("/v1/company/certificates", data);
  },

  deleteCompanyCertificate: async (id: number | string) => {
    return await api.delete<ApiResponse<null>>(`/v1/company/certificates/${id}`);
  },

  // School Certificates
  getSchoolCertificates: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<SchoolCertificate>>("/v1/school/certificates", { params });
  },

  generateCertificate: async (data: Record<string, unknown>) => {
    return await api.post<SchoolCertificate>("/v1/school/certificates/generate", data);
  },

  signSchoolCertificate: async (id: number | string) => {
    return await api.post<SchoolCertificate>(`/v1/school/certificates/${id}/sign`);
  },

  deleteSchoolCertificate: async (id: number | string) => {
    return await api.delete<unknown>(`/v1/school/certificates/${id}`);
  },

  downloadCertificate: async (id: number | string) => {
    return await api.get(`/v1/school/certificates/${id}`, { responseType: "blob" });
  },
};

