import api from '@/plugins/axios';
import { toDownloadedFile, unwrapBlobError } from '@/lib/download';
import type { ApiResponse, ApiPaginationResponse, DownloadedFile } from '@/types/api';
import type { ExportBatch } from '@/types/System/BackgroundJobs/job';
import type {
  DailyReport,
  DailyReportFilters,
  DailyReportFilterOptions,
  DailyReportExportParams,
  DailyReportZipParams,
} from '@/types/School/Reports/DailyReports/dailyReport';

export const DailyReportService = {
  getDailyReports: async (params?: DailyReportFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<DailyReport>>>('v1/school/reports/daily-reports', { params });
    return response.data;
  },

  getFilterOptions: async (params?: { academic_year_id?: number; major_id?: number }) => {
    const response = await api.get<ApiResponse<DailyReportFilterOptions>>('v1/school/reports/daily-reports/filter-options', { params });
    return response.data;
  },

  exportDailyReports: async (params: DailyReportExportParams) => {
    const response = await api.get<ApiResponse<ExportBatch>>('v1/school/reports/daily-reports/export', { params });
    return response.data;
  },

  /** Unduhan langsung berupa aliran ZIP; kesalahan JSON dari backend dibaca ulang dari Blob. */
  exportDailyReportsZip: async (params: DailyReportZipParams): Promise<DownloadedFile> => {
    try {
      const response = await api.get<Blob>('v1/school/reports/daily-reports/export-zip', { params, responseType: 'blob' });
      return toDownloadedFile(response, 'rekap_jurnal_harian.zip');
    } catch (error) {
      return unwrapBlobError(error);
    }
  },
};
