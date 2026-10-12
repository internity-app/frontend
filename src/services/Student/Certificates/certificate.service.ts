import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { Certificate, StudentCertificateFilters } from '@/types/Student/Certificates/certificate';

export const StudentCertificateService = {
  // StudentCertificateController::index -> paginator dibungkus ->response()->getData(true)
  getCertificates: async (params?: StudentCertificateFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Certificate>>>('v1/student/certificates', { params });
    return response.data;
  },

  getCertificateById: async (id: number) => {
    const response = await api.get<ApiResponse<Certificate>>(`v1/student/certificates/${id}`);
    return response.data;
  },
};
