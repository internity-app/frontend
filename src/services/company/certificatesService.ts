import { api } from "@/lib/api";
import { CompanyCertificate, PaginatedResponse, QueryParams } from "@/types";

export const certificatesService = {
  getCompanyCertificates: async (params?: QueryParams) => {
    return await api.get<PaginatedResponse<CompanyCertificate>>("/v1/company/certificates", { params });
  },
  createCompanyCertificate: async (data: FormData) => {
    return await api.post<CompanyCertificate>("/v1/company/certificates", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  deleteCompanyCertificate: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/certificates/${id}`);
  },
  getCompanyCertificateById: async (id: number | string) => {
    return await api.get<CompanyCertificate>(`/v1/company/certificates/${id}`);
  },
};
