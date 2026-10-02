import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supervisorsService } from "@/services/company/supervisorsService";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, CompanySupervisor } from "@/types";
import { CompanyStaffInput } from "@/schemas/company/companySchema";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateCompanyStaffMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<CompanySupervisor>, AxiosError<ApiErrorResponse>, CompanyStaffInput>({
    mutationFn: (data: CompanyStaffInput) => supervisorsService.createCompanyStaff(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.staffs() });
      toast.success("Pembimbing berhasil ditambahkan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateCompanyStaffMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<CompanySupervisor>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<CompanyStaffInput> }>({
    mutationFn: ({ id, payload }) => supervisorsService.updateCompanyStaff(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.staffs() });
      queryClient.invalidateQueries({ queryKey: queryKeys.staffDetail(variables.id) });
      toast.success("Pembimbing berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteCompanyStaffMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => supervisorsService.deleteCompanyStaff(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.staffs() });
      toast.success("Pembimbing berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
