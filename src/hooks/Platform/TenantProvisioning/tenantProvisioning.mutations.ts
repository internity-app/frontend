import { useMutation, useQueryClient } from '@tanstack/vue-query';
import type { AxiosError } from 'axios';
import { TenantProvisioningService } from '@/services/Platform/TenantProvisioning/tenantProvisioning.service';
import type {
  ProvisionCompanyPayload,
  ProvisionSchoolPayload,
  UpdatePlatformCompanyPayload,
  UpdatePlatformSchoolPayload,
} from '@/types/Platform/TenantProvisioning/tenantProvisioning';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useProvisionSchoolMutation = () => {
  const queryClient = useQueryClient();
  let idempotencyKey = crypto.randomUUID();

  return useMutation({
    mutationFn: (payload: ProvisionSchoolPayload) => TenantProvisioningService.provisionSchool(payload, idempotencyKey),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platform-schools'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
    onSettled: () => {
      idempotencyKey = crypto.randomUUID();
    },
  });
};

export const useUpdatePlatformSchoolMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdatePlatformSchoolPayload }) =>
      TenantProvisioningService.updateSchool(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platform-schools'] });
      queryClient.invalidateQueries({ queryKey: ['platform-school-detail'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const useDeletePlatformSchoolMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => TenantProvisioningService.deleteSchool(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platform-schools'] });
      queryClient.invalidateQueries({ queryKey: ['platform-school-detail'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const useProvisionCompanyMutation = () => {
  const queryClient = useQueryClient();
  let idempotencyKey = crypto.randomUUID();

  return useMutation({
    mutationFn: (payload: ProvisionCompanyPayload) => TenantProvisioningService.provisionCompany(payload, idempotencyKey),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platform-companies'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
    onSettled: () => {
      idempotencyKey = crypto.randomUUID();
    },
  });
};

export const useUpdatePlatformCompanyMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdatePlatformCompanyPayload }) =>
      TenantProvisioningService.updateCompany(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platform-companies'] });
      queryClient.invalidateQueries({ queryKey: ['platform-company-detail'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const useDeletePlatformCompanyMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => TenantProvisioningService.deleteCompany(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['platform-companies'] });
      queryClient.invalidateQueries({ queryKey: ['platform-company-detail'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};
