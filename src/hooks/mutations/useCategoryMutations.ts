import { useMutation, useQueryClient } from "@tanstack/react-query";
import { categoryService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { CreateCategoryPayload, UpdateCategoryPayload, MapMajorCategoryPayload, MapCompanyCategoryPayload } from "@/types";

export function useCreateCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateCategoryPayload) => {
      const res = await categoryService.createCategory(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kategori berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
    },
  });
}

export function useUpdateCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: UpdateCategoryPayload }) => {
      const res = await categoryService.updateCategory(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Kategori berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.categoryDetail(variables.id) });
    },
  });
}

export function useDeleteCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await categoryService.deleteCategory(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Kategori berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
    },
  });
}

export function useMapMajorCategoriesMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ majorId, payload }: { majorId: number | string; payload: MapMajorCategoryPayload }) => {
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

  return useMutation({
    mutationFn: async ({ companyId, payload }: { companyId: number | string; payload: MapCompanyCategoryPayload }) => {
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
