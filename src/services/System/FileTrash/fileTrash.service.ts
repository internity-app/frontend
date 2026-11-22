import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse } from '@/types/api';
import type { TrashedFile, FileTrashFilters } from '@/types/System/FileTrash/fileTrash';

export const FileTrashService = {
  async getTrashedFiles(filters?: FileTrashFilters): Promise<ApiResponse<ApiPaginationResponse<TrashedFile>>> {
    const response = await api.get<ApiResponse<ApiPaginationResponse<TrashedFile>>>('/v1/system/trash/files', { params: filters });
    return response.data;
  },

  async restoreFile(id: number | string): Promise<ApiResponse<void>> {
    const response = await api.post<ApiResponse<void>>(`/v1/system/trash/files/${id}/restore`);
    return response.data;
  },

  async forceDeleteFile(id: number | string): Promise<ApiResponse<void>> {
    const response = await api.delete<ApiResponse<void>>(`/v1/system/trash/files/${id}/force`);
    return response.data;
  }
};
