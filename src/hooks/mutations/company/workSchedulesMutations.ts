import { useMutation, useQueryClient } from "@tanstack/react-query";
import { workSchedulesService } from "@/services/company/workSchedulesService";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, WorkSchedule, BranchOverride } from "@/types";
import { CompanyShiftInput, BranchCalendarOverrideInput } from "@/schemas/company/companySchema";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateCompanyShiftMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<WorkSchedule>, AxiosError<ApiErrorResponse>, CompanyShiftInput>({
    mutationFn: (data: CompanyShiftInput) => workSchedulesService.createCompanyShift(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.shifts() });
      toast.success("Shift berhasil ditambahkan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateCompanyShiftMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<WorkSchedule>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<CompanyShiftInput> }>({
    mutationFn: ({ id, payload }) => workSchedulesService.updateCompanyShift(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.shifts() });
      queryClient.invalidateQueries({ queryKey: queryKeys.shiftDetail(variables.id) });
      toast.success("Shift berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteCompanyShiftMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => workSchedulesService.deleteCompanyShift(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.shifts() });
      toast.success("Shift berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useCreateCompanyBranchOverrideMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<BranchOverride>, AxiosError<ApiErrorResponse>, BranchCalendarOverrideInput>({
    mutationFn: (data: BranchCalendarOverrideInput) => workSchedulesService.createCompanyBranchOverride(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schedules() });
      toast.success("Kalender khusus cabang berhasil ditambahkan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateCompanyBranchOverrideMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<BranchOverride>, AxiosError<ApiErrorResponse>, { id: number | string; payload: BranchCalendarOverrideInput }>({
    mutationFn: ({ id, payload }) => workSchedulesService.updateCompanyBranchOverride(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schedules() });
      queryClient.invalidateQueries({ queryKey: queryKeys.branchOverrideDetail(variables.id) });
      toast.success("Kalender khusus cabang berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteCompanyBranchOverrideMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => workSchedulesService.deleteCompanyBranchOverride(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.schedules() });
      toast.success("Kalender khusus cabang berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
