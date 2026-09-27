import { AxiosResponse } from 'axios';
import { AcademicYear, ApiErrorResponse, AcademicYearPayload } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError } from "axios";
import { academicYearsService } from '@/services';
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateAcademicYearMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<AcademicYear>, AxiosError<ApiErrorResponse>, AcademicYearPayload>({
    mutationFn: async (payload) => {
      return await academicYearsService.createAcademicYear(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
      toast.success("Tahun ajaran berhasil dibuat");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateAcademicYearMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<AcademicYear>, AxiosError<ApiErrorResponse>, { id: number | string; payload: AcademicYearPayload }>({
    mutationFn: async ({ id, payload }) => {
      return await academicYearsService.updateAcademicYear(id, payload);
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYearDetail(variables.id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
      toast.success("Tahun ajaran berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteAcademicYearMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await academicYearsService.deleteAcademicYear(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
      toast.success("Tahun ajaran berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
