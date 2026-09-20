import { useMutation, useQueryClient } from "@tanstack/react-query";
import { branchesService } from "@/services/company/branchesService";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, CompanyBranch } from "@/types";
import { CompanyBranchInput } from "@/schemas/company/companySchema";

export function useCreateCompanyBranchMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<CompanyBranch>, AxiosError<ApiErrorResponse>, CompanyBranchInput>({
    mutationFn: (data: CompanyBranchInput) => branchesService.createBranch(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
    },
  });
}

export function useUpdateCompanyBranchMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<CompanyBranch>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<CompanyBranchInput> }>({
    mutationFn: ({ id, payload }) => branchesService.updateBranch(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
      queryClient.invalidateQueries({ queryKey: queryKeys.branchDetail(variables.id) });
    },
  });
}

export function useDeleteCompanyBranchMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => branchesService.deleteBranch(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.branches() });
    },
  });
}


