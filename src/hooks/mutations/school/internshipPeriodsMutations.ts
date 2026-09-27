import { AxiosResponse } from 'axios';
import { ApiErrorResponse, InternshipPeriod, InternshipPeriodPayload } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError } from "axios";
import { internshipPeriodsService } from '@/services';
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateInternshipPeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<InternshipPeriod>, AxiosError<ApiErrorResponse>, InternshipPeriodPayload>({
    mutationFn: async (payload) => {
      return await internshipPeriodsService.createInternshipPeriod(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
      toast.success("Periode PKL berhasil dibuat");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateInternshipPeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<InternshipPeriod>, AxiosError<ApiErrorResponse>, { id: number | string; payload: InternshipPeriodPayload }>({
    mutationFn: async ({ id, payload }) => {
      return await internshipPeriodsService.updateInternshipPeriod(id, payload);
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.periodDetail(variables.id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
      toast.success("Periode PKL berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteInternshipPeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id) => {
      return await internshipPeriodsService.deleteInternshipPeriod(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.periods() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.academicYears() });
      toast.success("Periode PKL berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
