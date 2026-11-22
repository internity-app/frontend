import api from '@/lib/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { PublicCertificate } from '@/types/Public/CertificateVerification/certificateVerification';

export const CertificateVerificationService = {
  getPublicCertificate: async (verificationCode: string) => {
    const response = await api.get<ApiResponse<PublicCertificate>>(`/v1/certificates/${encodeURIComponent(verificationCode)}`);
    return response.data;
  }
};
