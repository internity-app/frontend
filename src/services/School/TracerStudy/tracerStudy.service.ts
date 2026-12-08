import api from '@/lib/plugins/axios';
import { toDownloadedFile, unwrapBlobError } from '@/lib/file';
import type { ApiResponse, ApiPaginationResponse, DownloadedFile } from '@/types/api';
import type { ExportBatch } from '@/types/System/BackgroundJobs/job';
import type {
  TracerStudy,
  TracerStudyFilterOptions,
  TracerStudyFilters,
  TracerStudySummary,
  TracerStudySummaryFilters,
  AlumniArchiveExportPayload,
} from '@/types/School/TracerStudy/tracerStudy';

export const TracerStudyService = {
  getFilterOptions: async () => {
    const response = await api.get<ApiResponse<TracerStudyFilterOptions>>('v1/school/tracer-study/filter-options');
    return response.data;
  },

  getTracerStudies: async (params?: TracerStudyFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<TracerStudy>>>('v1/school/tracer-study', { params });
    return response.data;
  },

  getSummary: async (params?: TracerStudySummaryFilters) => {
    const response = await api.get<ApiResponse<TracerStudySummary>>('v1/school/tracer-study/summary', { params });
    return response.data;
  },

  exportTracerStudies: async (params?: Omit<TracerStudyFilters, 'page' | 'per_page'>): Promise<DownloadedFile> => {
    try {
      const response = await api.get<Blob>('v1/school/tracer-study/export', { params, responseType: 'blob' });
      return toDownloadedFile(response, 'tracer-study.xlsx');
    } catch (error) {
      return unwrapBlobError(error);
    }
  },

  exportArchiveZip: async (payload: AlumniArchiveExportPayload) => {
    const response = await api.post<ApiResponse<ExportBatch>>('v1/school/alumni/export-archive-zip', payload);
    return response.data;
  },
};
