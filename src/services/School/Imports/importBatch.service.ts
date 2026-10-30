import api from '@/plugins/axios';
import { toDownloadedFile, unwrapBlobError } from '@/lib/download';
import type { ApiResponse, ApiPaginationResponse, DownloadedFile } from '@/types/api';
import type { ImportBatch, ImportBatchFilters, ImportErrorFormat } from '@/types/School/Imports/importBatch';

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

  async downloadErrors(id: number, format: ImportErrorFormat): Promise<DownloadedFile> {
    try {
      const response = await api.get<Blob>(`v1/school/imports/${id}/download-errors`, { params: { format }, responseType: 'blob' });
      return toDownloadedFile(response, `import_errors_batch_${id}.${format}`);
    } catch (error) {
      return unwrapBlobError(error);
    }
  }
};
