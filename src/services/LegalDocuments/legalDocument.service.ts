import api from '@/lib/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { LegalDocument, LegalDocumentType } from '@/types/LegalDocuments/legalDocument';

export const PublicLegalDocumentService = {
  async getPublicDocument(type: LegalDocumentType): Promise<ApiResponse<LegalDocument>> {
    const response = await api.get<ApiResponse<LegalDocument>>(`/v1/legal-documents/${type}`);
    return response.data;
  },

  async submitConsent(id: number | string): Promise<ApiResponse<void>> {
    const response = await api.post<ApiResponse<void>>(`/v1/legal-documents/${id}/consent`);
    return response.data;
  },
};
