import { api } from "@/lib/api";
import { Certificate, PaginatedMeta } from "@/types";

export const certificateService = {
  // Company Certificates
  getCompanyCertificates: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: Certificate[]; meta?: PaginatedMeta }>("/v1/company/certificates", { params });
  },

  createCompanyCertificate: async (data: FormData) => {
    return await api.post("/v1/company/certificates", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  deleteCompanyCertificate: async (id: number | string) => {
    return await api.delete(`/v1/company/certificates/${id}`);
  },

  // School Certificates
  getSchoolCertificates: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: Certificate[]; meta?: PaginatedMeta }>("/v1/school/certificates", { params });
  },

  generateCertificate: async (data: Record<string, unknown>) => {
    return await api.post<{ data: Certificate }>("/v1/school/certificates/generate", data);
  },

  signSchoolCertificate: async (id: number | string) => {
    return await api.post<{ data: Certificate }>(`/v1/school/certificates/${id}/sign`);
  },

  deleteSchoolCertificate: async (id: number | string) => {
    return await api.delete(`/v1/school/certificates/${id}`);
  },

  downloadCertificate: async (id: number | string) => {
    return await api.get(`/v1/school/certificates/${id}`, { responseType: "blob" });
  },
};

