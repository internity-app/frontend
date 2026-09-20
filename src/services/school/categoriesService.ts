import { api } from "@/lib/api";
import { PaginatedMeta, QueryParams, Category, CreateCategoryPayload, UpdateCategoryPayload, MapMajorCategoryPayload, MapCompanyCategoryPayload } from "@/types";

export const categoriesService = {
  getCategories: async (params?: QueryParams) => {
    return await api.get<{ data: Category[]; meta?: PaginatedMeta }>("/v1/school/categories", { params });
  },

  createCategory: async (data: CreateCategoryPayload) => {
    return await api.post<{ data: Category }>("/v1/school/categories", data);
  },

  getCategoryById: async (id: number | string) => {
    return await api.get<{ data: Category }>(`/v1/school/categories/${id}`);
  },

  updateCategory: async (id: number | string, data: UpdateCategoryPayload) => {
    return await api.put<{ data: Category }>(`/v1/school/categories/${id}`, data);
  },

  deleteCategory: async (id: number | string) => {
    return await api.delete(`/v1/school/categories/${id}`);
  },

  mapMajorCategories: async (majorId: number | string, payload: MapMajorCategoryPayload) => {
    return await api.post(`/v1/school/majors/${majorId}/map-categories`, payload);
  },

  mapCompanyCategories: async (companyId: number | string, payload: MapCompanyCategoryPayload) => {
    return await api.post(`/v1/school/companies/${companyId}/map-categories`, payload);
  },

};
