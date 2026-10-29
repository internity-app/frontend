import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type {
  GenerateLetterNumberPayload,
  GeneratedLetterNumber,
  LetterNumberingFormat,
  LetterNumberingFormatFilters,
  LetterNumberingFormatPayload,
  LetterNumberingPreview,
  LetterNumberingPreviewPayload
} from '@/types/School/LetterNumbering/letterNumbering';

const BASE_URL = 'v1/school/letter-numbering-formats';

export const LetterNumberingService = {
  getFormats: async (filters: LetterNumberingFormatFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<LetterNumberingFormat>>>(BASE_URL, { params: filters });
    return response.data;
  },

  getFormatById: async (id: number) => {
    const response = await api.get<ApiResponse<LetterNumberingFormat>>(`${BASE_URL}/${id}`);
    return response.data;
  },

  createFormat: async (payload: LetterNumberingFormatPayload) => {
    const response = await api.post<ApiResponse<LetterNumberingFormat>>(BASE_URL, payload);
    return response.data;
  },

  updateFormat: async (id: number, payload: LetterNumberingFormatPayload) => {
    const response = await api.put<ApiResponse<LetterNumberingFormat>>(`${BASE_URL}/${id}`, payload);
    return response.data;
  },

  deleteFormat: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`${BASE_URL}/${id}`);
    return response.data;
  },

  /** Simulasi tanpa menaikkan counter di backend. */
  previewFormat: async (payload: LetterNumberingPreviewPayload) => {
    const response = await api.post<ApiResponse<LetterNumberingPreview>>(`${BASE_URL}/preview`, payload);
    return response.data;
  },

  /** Menaikkan counter format aktif untuk tipe dokumen dan mengembalikan nomor resminya. */
  generateNumber: async (payload: GenerateLetterNumberPayload) => {
    const response = await api.post<ApiResponse<GeneratedLetterNumber>>(`${BASE_URL}/generate`, payload);
    return response.data;
  }
};
