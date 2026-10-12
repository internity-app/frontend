import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  LegalDocument,
  LegalDocumentFilters,
  StoreLegalDocumentPayload,
} from '@/types/Platform/LegalDocuments/legalDocument';

export const LegalDocumentService = {
  async getLegalDocuments(filters?: LegalDocumentFilters): Promise<ApiResponse<ApiPaginationResponse<LegalDocument>>> {
    const response = await api.get<ApiResponse<ApiPaginationResponse<LegalDocument>>>('/v1/platform/legal-documents', { params: filters });
    return response.data;
  },

  async createLegalDocument(payload: StoreLegalDocumentPayload): Promise<ApiResponse<LegalDocument>> {
    const response = await api.post<ApiResponse<LegalDocument>>('/v1/platform/legal-documents', payload);
    return response.data;
  },

  async publishLegalDocument(id: number | string): Promise<ApiResponse<LegalDocument>> {
    const response = await api.post<ApiResponse<LegalDocument>>(`/v1/platform/legal-documents/${id}/publish`);
    return response.data;
  },
};
