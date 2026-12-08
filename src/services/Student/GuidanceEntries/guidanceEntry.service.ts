import api from '@/lib/plugins/axios';
import { toDownloadedFile, unwrapBlobError } from '@/lib/file';
import type { ApiResponse } from '@/types/api';
import type {
  GuidanceEntry,
  GuidanceEntryFilters,
  GuidanceEntryPayload,
  GuidanceJournal,
  GuidanceReportTitlePayload,
  StudentGuidanceEntriesResponse,
  UpdateGuidanceEntryPayload,
} from '@/types/Student/GuidanceEntries/guidanceEntry';

export const StudentGuidanceEntryService = {
  getEntries: async (params?: GuidanceEntryFilters) => {
    const response = await api.get<ApiResponse<StudentGuidanceEntriesResponse>>('v1/student/guidance-entries', { params });
    return response.data;
  },

  getEntryById: async (id: number) => {
    const response = await api.get<ApiResponse<GuidanceEntry>>(`v1/student/guidance-entries/${id}`);
    return response.data;
  },

  createEntry: async (payload: GuidanceEntryPayload) => {
    const response = await api.post<ApiResponse<GuidanceEntry>>('v1/student/guidance-entries', payload);
    return response.data;
  },

  updateEntry: async (id: number, payload: UpdateGuidanceEntryPayload) => {
    const response = await api.put<ApiResponse<GuidanceEntry>>(`v1/student/guidance-entries/${id}`, payload);
    return response.data;
  },

  deleteEntry: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/student/guidance-entries/${id}`);
    return response.data;
  },

  updateReportTitle: async (payload: GuidanceReportTitlePayload) => {
    const response = await api.put<ApiResponse<GuidanceJournal>>('v1/student/guidance-entries/report-title', payload);
    return response.data;
  },

  exportPdf: async (placementId?: number) => {
    try {
      const response = await api.get<Blob>('v1/student/guidance-entries/export-pdf', {
        params: placementId ? { internship_placement_id: placementId } : undefined,
        responseType: 'blob',
      });
      return toDownloadedFile(response, 'Jurnal_Bimbingan_PKL.pdf');
    } catch (error) {
      return unwrapBlobError(error);
    }
  },
};
