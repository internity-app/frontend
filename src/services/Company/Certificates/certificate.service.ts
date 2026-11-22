import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { RevokeCertificatePayload } from '@/types/School/Certificates/certificate';
import type {
  Certificate,
  CompanyCertificateFilters,
  CompanyCertificateFilterOptions,
  CompanyCertificateFilterOptionsParams,
  UploadCompanyCertificatePayload,
} from '@/types/Company/Certificates/certificate';

export const CompanyCertificateService = {
  getCertificates: async (params?: CompanyCertificateFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Certificate>>>('v1/company/certificates', { params });
    return response.data;
  },

  getCertificateById: async (id: number) => {
    const response = await api.get<ApiResponse<Certificate>>(`v1/company/certificates/${id}`);
    return response.data;
  },

  getFilterOptions: async (params?: CompanyCertificateFilterOptionsParams) => {
    const response = await api.get<ApiResponse<CompanyCertificateFilterOptions>>('v1/company/certificates/filter-options', { params });
    return response.data;
  },

  uploadCertificate: async (payload: UploadCompanyCertificatePayload) => {
    const formData = new FormData();
    formData.append('internship_placement_id', String(payload.internship_placement_id));
    formData.append('certificate_file', payload.certificate_file);
    formData.append('certificate_number', payload.certificate_number);

    const response = await api.post<ApiResponse<Certificate>>('v1/company/certificates', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  revokeCertificate: async (id: number, payload: RevokeCertificatePayload) => {
    const response = await api.post<ApiResponse<Certificate>>(`v1/company/certificates/${id}/revoke`, payload);
    return response.data;
  },

  deleteCertificate: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/company/certificates/${id}`);
    return response.data;
  },
};
