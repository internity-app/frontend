import { useMutation, useQueryClient } from "@tanstack/react-query";
import { branchesService } from "@/services/company/branchesService";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, CompanyBranch } from "@/types";
import { CompanyBranchInput } from "@/schemas/company/companySchema";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateCompanyBranchMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<CompanyBranch>, AxiosError<ApiErrorResponse>, CompanyBranchInput>({
    mutationFn: (data: CompanyBranchInput) => branchesService.createCompanyBranch(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
      toast.success("Cabang berhasil dibuat");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateCompanyBranchMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<CompanyBranch>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<CompanyBranchInput> }>({
    mutationFn: ({ id, payload }) => branchesService.updateCompanyBranch(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
      queryClient.invalidateQueries({ queryKey: queryKeys.branchDetail(variables.id) });
      toast.success("Cabang berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteCompanyBranchMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => branchesService.deleteCompanyBranch(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
      toast.success("Cabang berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
