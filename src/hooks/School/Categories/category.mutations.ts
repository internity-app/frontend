import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { CategoryService } from '@/services/School/Categories/category.service';
import { toast } from '@/lib/toast';
import type { BulkMapCompanyCategoriesPayload, BulkMapMajorCategoriesPayload, CreateCategoryPayload, UpdateCategoryPayload, MapCategoriesPayload } from '@/types/School/Categories/category';
import type { Category } from '@/types/School/Categories/category';
import type { ApiErrorResponse, ApiResponse } from '@/types/api';
import type { AxiosError } from 'axios';

export const useCreateCategoryMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCategoryPayload) => CategoryService.createCategory(payload),
    onSuccess: (res: ApiResponse<Category | void>) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-categories'] });
      queryClient.invalidateQueries({ queryKey: ['school-categories-list'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useUpdateCategoryMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateCategoryPayload }) =>
      CategoryService.updateCategory(id, payload),
    onSuccess: (res: ApiResponse<Category | void>) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-categories'] });
      queryClient.invalidateQueries({ queryKey: ['school-categories-list'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useDeleteCategoryMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => CategoryService.deleteCategory(id),
    onSuccess: (res: ApiResponse<Category | void>) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-categories'] });
      queryClient.invalidateQueries({ queryKey: ['school-categories-list'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useMapMajorCategoriesMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ majorId, payload }: { majorId: number; payload: MapCategoriesPayload }) =>
      CategoryService.mapMajorCategories(majorId, payload),
    onSuccess: (res: ApiResponse<Category | void>) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-categories'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useBulkMapMajorCategoriesMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BulkMapMajorCategoriesPayload) => CategoryService.bulkMapMajorCategories(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-categories'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useBulkMapCompanyCategoriesMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BulkMapCompanyCategoriesPayload) => CategoryService.bulkMapCompanyCategories(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-categories'] });
      queryClient.invalidateQueries({ queryKey: ['school-companies'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useMapCompanyCategoriesMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ companyId, payload }: { companyId: number; payload: MapCategoriesPayload }) =>
      CategoryService.mapCompanyCategories(companyId, payload),
    onSuccess: (res: ApiResponse<Category | void>) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-categories'] });
      queryClient.invalidateQueries({ queryKey: ['school-companies'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};
