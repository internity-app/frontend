import { useMutation, useQueryClient } from '@tanstack/vue-query';
import type { AxiosError } from 'axios';
import { TenantProvisioningService } from '@/services/Platform/TenantProvisioning/tenantProvisioning.service';
import type { ProvisionCompanyPayload, ProvisionSchoolPayload } from '@/types/Platform/TenantProvisioning/tenantProvisioning';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useProvisionSchoolMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ProvisionSchoolPayload) => TenantProvisioningService.provisionSchool(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useProvisionCompanyMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ProvisionCompanyPayload) => TenantProvisioningService.provisionCompany(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
