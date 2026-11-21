import api from '@/plugins/axios';
import { toDownloadedFile, unwrapBlobError } from '@/lib/file';
import type { ApiResponse, ApiPaginationResponse, DownloadedFile } from '@/types/api';
import type { DownloadImportReportParams, ImportBatch, ImportBatchFilters } from '@/types/School/Imports/importBatch';

export const ImportBatchService = {
  async getImportBatches(filters?: ImportBatchFilters): Promise<ApiResponse<ApiPaginationResponse<ImportBatch>>> {
    const response = await api.get<ApiResponse<ApiPaginationResponse<ImportBatch>>>('v1/school/imports', { params: filters });
    return response.data;
  },

  async getImportBatchDetail(id: number | string): Promise<ApiResponse<ImportBatch>> {
    const response = await api.get<ApiResponse<ImportBatch>>(`v1/school/imports/${id}`);
    return response.data;
  },

  /** Dipakai impor Siswa dan Penempatan: izinnya `*:create`, sama dengan izin mengunggah. */
  async getImportProgress(id: number | string): Promise<ApiResponse<ImportBatch>> {
    const response = await api.get<ApiResponse<ImportBatch>>(`v1/system/imports/${id}`);
    return response.data;
  },

  async cancelImportBatch(id: number): Promise<ApiResponse<ImportBatch>> {
    const response = await api.post<ApiResponse<ImportBatch>>(`v1/school/imports/${id}/cancel`);
    return response.data;
  },

  async downloadReport(id: number, { format, type }: DownloadImportReportParams): Promise<DownloadedFile> {
    try {
      const response = await api.get<Blob>(`v1/school/imports/${id}/download-report`, { params: { format, type }, responseType: 'blob' });
      return toDownloadedFile(response, `import_report_batch_${id}${type ? `_${type}` : ''}.${format}`);
    } catch (error) {
      return unwrapBlobError(error);
    }
  }
};
