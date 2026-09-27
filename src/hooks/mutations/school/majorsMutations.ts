import { AxiosResponse } from 'axios';
import { ApiErrorResponse, Major, MajorPayload, MapMajorCategoryPayload } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError } from "axios";
import { categoriesService, majorsService } from '@/services';
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useMapMajorCategoriesMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, { majorId: number | string; payload: MapMajorCategoryPayload }>({
    mutationFn: async ({ majorId, payload }) => {
      return await categoriesService.mapMajorCategories(majorId, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      toast.success("Pemetaan kategori jurusan berhasil disimpan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useCreateMajorMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<Major>, AxiosError<ApiErrorResponse>, MajorPayload>({
    mutationFn: async (payload) => {
      return await majorsService.createMajor(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      toast.success("Jurusan berhasil ditambahkan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateMajorMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<Major>, AxiosError<ApiErrorResponse>, { id: number | string; payload: MajorPayload }>({
    mutationFn: async ({ id, payload }) => {
      return await majorsService.updateMajor(id, payload);
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.majorDetail(variables.id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      toast.success("Jurusan berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteMajorMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await majorsService.deleteMajor(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.majors() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.classes() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories() });
      toast.success("Jurusan berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
