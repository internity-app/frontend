import { useMutation, useQueryClient } from "@tanstack/react-query";
import { categoryService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { Category, CreateCategoryPayload, UpdateCategoryPayload, MapMajorCategoryPayload, MapCompanyCategoryPayload, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";

export function useCreateCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation<{ data: Category }, AxiosError<ApiErrorResponse>, CreateCategoryPayload>({
    mutationFn: async (payload) => {
      const res = await categoryService.createCategory(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kategori berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
    },
  });
}

export function useUpdateCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation<{ data: Category }, AxiosError<ApiErrorResponse>, { id: number | string; payload: UpdateCategoryPayload }>({
    mutationFn: async ({ id, payload }) => {
      const res = await categoryService.updateCategory(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Kategori berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.categoryDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
    },
  });
}

export function useDeleteCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      const res = await categoryService.deleteCategory(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kategori berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
    },
  });
}

export function useMapMajorCategoriesMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { majorId: number | string; payload: MapMajorCategoryPayload }>({
    mutationFn: async ({ majorId, payload }) => {
      const res = await categoryService.mapMajorCategories(majorId, payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Pemetaan kategori jurusan berhasil disimpan");
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
    },
  });
}

export function useMapCompanyCategoriesMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { companyId: number | string; payload: MapCompanyCategoryPayload }>({
    mutationFn: async ({ companyId, payload }) => {
      const res = await categoryService.mapCompanyCategories(companyId, payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Pemetaan kategori industri berhasil disimpan");
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
    },
  });
}
