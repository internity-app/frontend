import { useQuery } from '@tanstack/vue-query';
import type { AxiosError } from 'axios';
import type { Ref } from 'vue';
import { TenantProvisioningService } from '@/services/Platform/TenantProvisioning/tenantProvisioning.service';
import type { ApiErrorResponse } from '@/types/api';
import type { PlatformTenantFilters } from '@/types/Platform/TenantProvisioning/tenantProvisioning';
import { toast } from '@/lib/toast';

export const usePlatformSchoolsListQuery = (filters: Ref<PlatformTenantFilters>) => {
  return useQuery({
    queryKey: ['platform-schools', filters],
    queryFn: () => TenantProvisioningService.getSchools(filters.value),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};

export const usePlatformSchoolDetailQuery = (id: Ref<number>) => {
  return useQuery({
    queryKey: ['platform-school-detail', id],
    queryFn: () => TenantProvisioningService.getSchoolById(id.value),
    enabled: () => id.value > 0,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};

export const usePlatformCompaniesListQuery = (filters: Ref<PlatformTenantFilters>) => {
  return useQuery({
    queryKey: ['platform-companies', filters],
    queryFn: () => TenantProvisioningService.getCompanies(filters.value),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};

export const usePlatformCompanyDetailQuery = (id: Ref<number>) => {
  return useQuery({
    queryKey: ['platform-company-detail', id],
    queryFn: () => TenantProvisioningService.getCompanyById(id.value),
    enabled: () => id.value > 0,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};
