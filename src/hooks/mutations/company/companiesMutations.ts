import { useMutation, useQueryClient } from "@tanstack/react-query";
import { companiesService } from "@/services/company/companiesService";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, Company, ImportBatchItem } from "@/types";
import { handleSyncExport } from "@/lib/export";
import { CreateSchoolCompanyInput, UpdateSchoolCompanyInput } from "@/schemas/company/companySchema";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useCreateSchoolCompanyMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<Company>, AxiosError<ApiErrorResponse>, CreateSchoolCompanyInput>({
    mutationFn: (data: CreateSchoolCompanyInput) => companiesService.createSchoolCompany(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
      toast.success("Perusahaan berhasil ditambahkan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateSchoolCompanyMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<Company>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<UpdateSchoolCompanyInput> }>({
    mutationFn: ({ id, payload }) => companiesService.updateSchoolCompany(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
      queryClient.invalidateQueries({ queryKey: queryKeys.companyDetail(variables.id) });
      toast.success("Perusahaan berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteSchoolCompanyMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => companiesService.deleteSchoolCompany(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
      toast.success("Perusahaan berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useImportSchoolCompaniesMutation() {
  return useMutation<AxiosResponse<ImportBatchItem>, AxiosError<ApiErrorResponse>, { file: File; duplicateStrategy: string; schoolId?: string | number }>({
    mutationFn: async (payload) => {
      return await companiesService.importCompanies(payload.file, payload.duplicateStrategy, payload.schoolId);
    },
    onSuccess: () => {
      toast.success("Proses impor data perusahaan telah dimulai");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDownloadSchoolCompanyTemplateMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, void>({
    mutationFn: async () => {
      await handleSyncExport({
        triggerExport: () => companiesService.downloadImportTemplate(),
        successMessage: "Template impor berhasil diunduh.",
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}
