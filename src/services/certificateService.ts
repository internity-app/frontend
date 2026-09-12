import { api } from "@/lib/api";
import { CompanyCertificate, SchoolCertificate, PaginatedResponse, ApiResponse, QueryParams } from "@/types";

export const certificateService = {
  getCompanyCertificates: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<CompanyCertificate>>("/v1/company/certificates", { params });
  },

  createCompanyCertificate: async (data: FormData) => {
    return await api.post<ApiResponse<CompanyCertificate>>("/v1/company/certificates", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  deleteCompanyCertificate: async (id: number | string) => {
    return await api.delete<ApiResponse<void>>(`/v1/company/certificates/${id}`);
  },

  getCompanyCertificateById: async (id: number | string) => {
    return await api.get<ApiResponse<CompanyCertificate>>(`/v1/company/certificates/${id}`);
  },

  getSchoolCertificates: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<SchoolCertificate>>("/v1/school/certificates", { params });
  },

  getSchoolCertificateById: async (id: number | string) => {
    return await api.get<ApiResponse<SchoolCertificate>>(`/v1/school/certificates/${id}`);
  },

  generateCertificate: async (data: Partial<SchoolCertificate> | FormData) => {
    return await api.post<SchoolCertificate>("/v1/school/certificates/generate", data);
  },

  signSchoolCertificate: async (id: number | string) => {
    return await api.post<SchoolCertificate>(`/v1/school/certificates/${id}/sign`);
  },

  deleteSchoolCertificate: async (id: number | string) => {
    return await api.delete<void>(`/v1/school/certificates/${id}`);
  },

  getStudentCertificates: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<SchoolCertificate>>("/v1/student/certificates", { params });
  },

  getStudentCertificateDetail: async (id: number | string) => {
    return await api.get<SchoolCertificate>(`/v1/student/certificates/${id}`, {
      headers: { "X-Show-Toast-On-Error": "true" },
    });
  },
};
