import api from '@/plugins/axios';
import { toDownloadedFile, unwrapBlobError } from '@/lib/download';
import type { ApiResponse, ApiPaginationResponse, DownloadedFile } from '@/types/api';
import type {
  TracerStudy,
  TracerStudyFilters,
  TracerStudySummary,
  TracerStudySummaryFilters,
  AlumniArchiveExportPayload,
} from '@/types/School/TracerStudy/tracerStudy';

export const TracerStudyService = {
  // AlumniTracerController::index memakai ->response()->getData(true), jadi bentuk paginasi lengkap.
  getTracerStudies: async (params?: TracerStudyFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<TracerStudy>>>('v1/school/tracer-study', { params });
    return response.data;
  },

  getSummary: async (params?: TracerStudySummaryFilters) => {
    const response = await api.get<ApiResponse<TracerStudySummary>>('v1/school/tracer-study/summary', { params });
    return response.data;
  },

  // Unduhan langsung (xlsx), bukan export batch.
  exportTracerStudies: async (params?: Omit<TracerStudyFilters, 'page' | 'per_page'>): Promise<DownloadedFile> => {
    try {
      const response = await api.get<Blob>('v1/school/tracer-study/export', { params, responseType: 'blob' });
      return toDownloadedFile(response, 'tracer-study.xlsx');
    } catch (error) {
      return unwrapBlobError(error);
    }
  },

  exportArchiveZip: async (payload: AlumniArchiveExportPayload): Promise<DownloadedFile> => {
    try {
      const response = await api.post<Blob>('v1/school/alumni/export-archive-zip', payload, { responseType: 'blob' });
      return toDownloadedFile(response, 'arsip-alumni.zip');
    } catch (error) {
      return unwrapBlobError(error);
    }
  },
};
