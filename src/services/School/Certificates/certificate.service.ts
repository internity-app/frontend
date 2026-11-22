import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse, BulkResult } from '@/types/api';
import type {
  BulkGenerateCertificatePayload,
  BulkSignCertificatePayload,
  Certificate,
  CertificateExportParams,
  CertificateFilters,
  GenerateCertificatePayload,
  RevokeCertificatePayload
} from '@/types/School/Certificates/certificate';
import type { ExportBatch } from '@/types/System/BackgroundJobs/job';

export const CertificateService = {
  getCertificates: async (params?: CertificateFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Certificate>>>('v1/school/certificates', { params });
    return response.data;
  },

  exportCertificates: async (params: CertificateExportParams) => {
    const response = await api.post<ApiResponse<ExportBatch>>('v1/school/reports/certificates/export', params);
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

  bulkGenerateCertificates: async (payload: BulkGenerateCertificatePayload) => {
    const response = await api.post<ApiResponse<BulkResult>>('v1/school/certificates/bulk-generate', payload);
    return response.data;
  },

  bulkSignCertificates: async (payload: BulkSignCertificatePayload) => {
    const response = await api.post<ApiResponse<BulkResult>>('v1/school/certificates/bulk-sign', payload);
    return response.data;
  },

  signCertificate: async (id: number) => {
    const response = await api.post<ApiResponse<Certificate>>(`v1/school/certificates/${id}/sign`);
    return response.data;
  },

  revokeCertificate: async (id: number, payload: RevokeCertificatePayload) => {
    const response = await api.post<ApiResponse<Certificate>>(`v1/school/certificates/${id}/revoke`, payload);
    return response.data;
  },

  deleteCertificate: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/school/certificates/${id}`);
    return response.data;
  }
};
