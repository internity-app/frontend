import { AxiosResponse } from 'axios';
import { ApiErrorResponse, Category, CreateCategoryPayload, MapCompanyCategoryPayload, UpdateCategoryPayload } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError } from "axios";
import { categoriesService } from '@/services';
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: Category }>, AxiosError<ApiErrorResponse>, CreateCategoryPayload>({
    mutationFn: async (payload) => {
      return await categoriesService.createCategory(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
      toast.success("Kategori berhasil dibuat");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: Category }>, AxiosError<ApiErrorResponse>, { id: number | string; payload: UpdateCategoryPayload }>({
    mutationFn: async ({ id, payload }) => {
      return await categoriesService.updateCategory(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.categoryDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
      toast.success("Kategori berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await categoriesService.deleteCategory(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
      toast.success("Kategori berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useMapCompanyCategoriesMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, { companyId: number | string; payload: MapCompanyCategoryPayload }>({
    mutationFn: async ({ companyId, payload }) => {
      return await categoriesService.mapCompanyCategories(companyId, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
      toast.success("Pemetaan kategori berhasil disimpan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
