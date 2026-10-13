import api from '@/plugins/axios';
import type { ApiResponse } from '@/types/api';
import type { GlobalSearchData, GlobalSearchParams } from '@/types/Search/search';

export const SearchService = {
  async globalSearch(params: GlobalSearchParams): Promise<ApiResponse<GlobalSearchData>> {
    const response = await api.get<ApiResponse<GlobalSearchData>>('v1/search', { params });
    return response.data;
  },
};
