import { api } from "@/lib/api";
import { Certificate, PaginatedMeta } from "@/types";

export const certificateService = {
  getCompanyCertificates: async (params?: Record<string, any>) => {
    return await api.get<{ data: Certificate[]; meta?: PaginatedMeta }>("/v1/company/certificates", { params });
  },

  getSchoolCertificates: async (params?: Record<string, any>) => {
    return await api.get<{ data: Certificate[]; meta?: PaginatedMeta }>("/v1/school-certificates", { params });
  },

  generateCertificate: async (data: Record<string, any>) => {
    return await api.post<{ data: Certificate }>("/v1/certificates/generate", data);
  },

  downloadCertificate: async (id: number | string) => {
    return await api.get(`/v1/certificates/${id}/download`, { responseType: "blob" });
  },
};
