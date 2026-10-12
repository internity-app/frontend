import api from '@/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { ImportBatch, ImportBatchFilters } from '@/types/School/Imports/importBatch';

export const ImportBatchService = {
  async getImportBatches(filters?: ImportBatchFilters): Promise<ApiResponse<ApiPaginationResponse<ImportBatch>>> {
    const response = await api.get<ApiResponse<ApiPaginationResponse<ImportBatch>>>('v1/school/imports', { params: filters });
    return response.data;
  },

  async getImportBatchDetail(id: number | string): Promise<ApiResponse<ImportBatch>> {
    const response = await api.get<ApiResponse<ImportBatch>>(`v1/school/imports/${id}`);
    return response.data;
  }
};
