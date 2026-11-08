import api from '@/plugins/axios';
import { toDownloadedFile, unwrapBlobError } from '@/lib/file';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { GuidanceEntry, GuidanceJournal } from '@/types/Student/GuidanceEntries/guidanceEntry';
import type {
  BatchSignGuidanceEntriesPayload,
  BatchSignGuidanceEntriesResult,
  SchoolGuidanceEntryFilters,
  SchoolReportTitlePayload,
  SignGuidanceEntryPayload,
} from '@/types/School/GuidanceEntries/guidanceEntry';

export const SchoolGuidanceEntryService = {
  getEntries: async (params?: SchoolGuidanceEntryFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<GuidanceEntry>>>('v1/school/guidance-entries', { params });
    return response.data;
  },

  getEntryById: async (id: number) => {
    const response = await api.get<ApiResponse<GuidanceEntry>>(`v1/school/guidance-entries/${id}`);
    return response.data;
  },

  signEntry: async (id: number, payload: SignGuidanceEntryPayload) => {
    const response = await api.post<ApiResponse<GuidanceEntry>>(`v1/school/guidance-entries/${id}/sign`, payload);
    return response.data;
  },

  batchSign: async (payload: BatchSignGuidanceEntriesPayload) => {
    const response = await api.post<ApiResponse<BatchSignGuidanceEntriesResult>>('v1/school/guidance-entries/batch-sign', payload);
    return response.data;
  },

  signJournal: async (placementId: number) => {
    const response = await api.post<ApiResponse<GuidanceJournal>>(`v1/school/guidance-entries/placements/${placementId}/sign-journal`);
    return response.data;
  },

  updateReportTitle: async (placementId: number, payload: SchoolReportTitlePayload) => {
    const response = await api.put<ApiResponse<GuidanceJournal>>(`v1/school/guidance-entries/placements/${placementId}/report-title`, payload);
    return response.data;
  },

  exportPdf: async (placementId: number) => {
    try {
      const response = await api.get<Blob>(`v1/school/guidance-entries/placements/${placementId}/export-pdf`, { responseType: 'blob' });
      return toDownloadedFile(response, 'Jurnal_Bimbingan_PKL.pdf');
    } catch (error) {
      return unwrapBlobError(error);
    }
  },
};
