import api from '@/lib/plugins/axios';
import type { ApiResponse, ApiPaginationResponse, BulkResult } from '@/types/api';
import type { BulkMapCompanyCategoriesPayload, BulkMapMajorCategoriesPayload, Category, CreateCategoryPayload, UpdateCategoryPayload, MapCategoriesPayload } from '@/types/School/Categories/category';

export const CategoryService = {
  async getCategories(params?: Record<string, string | number | boolean | unknown>) {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Category>>>('v1/school/categories', { params });
    return response.data;
  },

  async getCategoryById(id: number) {
    const response = await api.get<ApiResponse<Category>>(`v1/school/categories/${id}`);
    return response.data;
  },

  async createCategory(payload: CreateCategoryPayload) {
    const response = await api.post<ApiResponse<Category>>('v1/school/categories', payload);
    return response.data;
  },

  async updateCategory(id: number, payload: UpdateCategoryPayload) {
    const response = await api.put<ApiResponse<Category>>(`v1/school/categories/${id}`, payload);
    return response.data;
  },

  async deleteCategory(id: number) {
    const response = await api.delete<ApiResponse<void>>(`v1/school/categories/${id}`);
    return response.data;
  },

  async mapMajorCategories(majorId: number, payload: MapCategoriesPayload) {
    const response = await api.post<ApiResponse<void>>(`v1/school/majors/${majorId}/map-categories`, payload);
    return response.data;
  },

  async mapCompanyCategories(companyId: number, payload: MapCategoriesPayload) {
    const response = await api.post<ApiResponse<void>>(`v1/school/companies/${companyId}/map-categories`, payload);
    return response.data;
  },

  async bulkMapMajorCategories(payload: BulkMapMajorCategoriesPayload) {
    const response = await api.post<ApiResponse<BulkResult>>('v1/school/majors/bulk-map-categories', payload);
    return response.data;
  },

  async bulkMapCompanyCategories(payload: BulkMapCompanyCategoriesPayload) {
    const response = await api.post<ApiResponse<BulkResult>>('v1/school/companies/bulk-map-categories', payload);
    return response.data;
  },
};
