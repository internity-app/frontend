import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { CompanyService } from '@/services/School/Companies/company.service';
import { toast } from '@/lib/toast';
import { saveDownloadedFile } from '@/lib/file';
import type { CreateCompanyPayload, UpdateCompanyPayload, ConnectPartnerPayload, ImportCompanyPayload } from '@/types/School/Companies/company';
import type { ApiErrorResponse, ImportFileFormat } from '@/types/api';
import type { AxiosError } from 'axios';

const invalidateCompanies = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ['school-companies'] });
  queryClient.invalidateQueries({ queryKey: ['school-company-detail'] });
  queryClient.invalidateQueries({ queryKey: ['school-companies-directory'] });
};

export const useCreateCompanyMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCompanyPayload) => CompanyService.createCompany(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateCompanies(queryClient);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateCompanyMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateCompanyPayload }) =>
      CompanyService.updateCompany(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateCompanies(queryClient);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteCompanyMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => CompanyService.deleteCompany(id),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateCompanies(queryClient);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useConnectPartnerMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: ConnectPartnerPayload }) =>
      CompanyService.connectPartner(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateCompanies(queryClient);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useSeverCompanyAdminMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => CompanyService.severAdmin(id),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateCompanies(queryClient);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useImportCompanyMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ImportCompanyPayload) => CompanyService.importCompany(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['importBatches'] });
      queryClient.invalidateQueries({ queryKey: ['school-company-invitations'] });
      invalidateCompanies(queryClient);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDownloadCompanyImportTemplateMutation = () => {
  return useMutation({
    mutationFn: (format: ImportFileFormat) => CompanyService.downloadImportTemplate(format),
    onSuccess: (file) => {
      saveDownloadedFile(file);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
