import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  LegalDocument,
  LegalDocumentFilters,
  StoreLegalDocumentPayload,
  UpdateLegalDocumentPayload,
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

  async updateLegalDocument(id: number | string, payload: UpdateLegalDocumentPayload): Promise<ApiResponse<LegalDocument>> {
    const response = await api.put<ApiResponse<LegalDocument>>(`/v1/platform/legal-documents/${id}`, payload);
    return response.data;
  },

  async deleteLegalDocument(id: number | string): Promise<ApiResponse> {
    const response = await api.delete<ApiResponse>(`/v1/platform/legal-documents/${id}`);
    return response.data;
  },

  async publishLegalDocument(id: number | string): Promise<ApiResponse<LegalDocument>> {
    const response = await api.post<ApiResponse<LegalDocument>>(`/v1/platform/legal-documents/${id}/publish`);
    return response.data;
  },

  async getLegalDocumentDetail(id: number | string): Promise<ApiResponse<LegalDocument>> {
    const response = await api.get<ApiResponse<LegalDocument>>(`/v1/platform/legal-documents/${id}`);
    return response.data;
  },
};
