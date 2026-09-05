import { useMutation, useQueryClient } from "@tanstack/react-query";
import { categoryService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Category, CreateCategoryPayload, UpdateCategoryPayload, MapMajorCategoryPayload, MapCompanyCategoryPayload, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

export function useCreateCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: Category }>, AxiosError<ApiErrorResponse>, CreateCategoryPayload>({
    mutationFn: async (payload) => {
      return await categoryService.createCategory(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
    },
  });
}

export function useUpdateCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: Category }>, AxiosError<ApiErrorResponse>, { id: number | string; payload: UpdateCategoryPayload }>({
    mutationFn: async ({ id, payload }) => {
      return await categoryService.updateCategory(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.categoryDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
    },
  });
}

export function useDeleteCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await categoryService.deleteCategory(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
    },
  });
}

export function useMapMajorCategoriesMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, { majorId: number | string; payload: MapMajorCategoryPayload }>({
    mutationFn: async ({ majorId, payload }) => {
      return await categoryService.mapMajorCategories(majorId, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
    },
  });
}

export function useMapCompanyCategoriesMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, { companyId: number | string; payload: MapCompanyCategoryPayload }>({
    mutationFn: async ({ companyId, payload }) => {
      return await categoryService.mapCompanyCategories(companyId, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
    },
  });
}
