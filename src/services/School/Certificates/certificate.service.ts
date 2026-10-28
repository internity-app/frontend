import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  BatchCertificateResult,
  BatchGenerateCertificatePayload,
  BatchSignCertificatePayload,
  Certificate,
  CertificateFilters,
  GenerateCertificatePayload
} from '@/types/School/Certificates/certificate';

export const CertificateService = {
  getCertificates: async (params?: CertificateFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Certificate>>>('v1/school/certificates', { params });
    return response.data;
  },

  getCertificateById: async (id: number) => {
    const response = await api.get<ApiResponse<Certificate>>(`v1/school/certificates/${id}`);
    return response.data;
  },

  generateCertificate: async (payload: GenerateCertificatePayload) => {
    const response = await api.post<ApiResponse<Certificate>>('v1/school/certificates/generate', payload);
    return response.data;
  },

  batchGenerateCertificates: async (payload: BatchGenerateCertificatePayload) => {
    const response = await api.post<ApiResponse<BatchCertificateResult>>('v1/school/certificates/batch-generate', payload);
    return response.data;
  },

  batchSignCertificates: async (payload: BatchSignCertificatePayload) => {
    const response = await api.post<ApiResponse<BatchCertificateResult>>('v1/school/certificates/batch-sign', payload);
    return response.data;
  },

  signCertificate: async (id: number) => {
    const response = await api.post<ApiResponse<Certificate>>(`v1/school/certificates/${id}/sign`);
    return response.data;
  },

  deleteCertificate: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/school/certificates/${id}`);
    return response.data;
  }
};
