import api from '@/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { PublicCertificate } from '@/types/Public/CertificateVerification/certificateVerification';

export const CertificateVerificationService = {
  getPublicCertificate: async (certificateNumber: string) => {
    const response = await api.get<ApiResponse<PublicCertificate>>(`/v1/certificates/${encodeURIComponent(certificateNumber)}`);
    return response.data;
  }
};
