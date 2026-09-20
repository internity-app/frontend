import { api } from "@/lib/api";
import { SchoolCertificate, PaginatedResponse, QueryParams } from "@/types";

export const certificatesService = {
  getStudentCertificates: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<SchoolCertificate>>("/v1/student/certificates", { params });
  },

  getStudentCertificateDetail: async (id: number | string) => {
    return await api.get<SchoolCertificate>(`/v1/student/certificates/${id}`, {
      headers: { "X-Show-Toast-On-Error": "true" },
    });
  },
};
