import { api } from "@/lib/api";
import { PaginatedResponse, QueryParams, SchoolCertificate } from "@/types";

export const certificatesService = {
  getSchoolCertificates: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<SchoolCertificate>>("/v1/school/certificates", { params });
  },

  getSchoolCertificateById: async (id: number | string) => {
    return await api.get<SchoolCertificate>(`/v1/school/certificates/${id}`);
  },

  signSchoolCertificate: async (id: number | string) => {
    return await api.post<SchoolCertificate>(`/v1/school/certificates/${id}/sign`);
  },

  deleteSchoolCertificate: async (id: number | string) => {
    return await api.delete<void>(`/v1/school/certificates/${id}`);
  },

  generateCertificate: async (data: Partial<SchoolCertificate> | FormData) => {
    return await api.post<SchoolCertificate>("/v1/school/certificates/generate", data);
  },

};
