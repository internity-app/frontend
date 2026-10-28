import { useQuery } from '@tanstack/vue-query';
import { CompanyService } from '@/services/School/Companies/company.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { Ref } from 'vue';
import type { CompanyFilters } from '@/types/School/Companies/company';

export const useSchoolCompaniesQuery = (filters: Ref<Record<string, string | number> | CompanyFilters>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['school-companies', filters],
    queryFn: () => CompanyService.getCompanies(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useCompanyDetailQuery = (id: Ref<number>) => {
  return useQuery({
    queryKey: ['school-company-detail', id],
    queryFn: () => CompanyService.getCompanyById(id.value),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useSearchCompanyDirectoryQuery = (search: Ref<string>, limit?: number, minLength = 2) => {
  return useQuery({
    queryKey: ['school-companies-directory', search, limit],
    queryFn: () => CompanyService.searchDirectory(search.value.trim(), limit),
    enabled: () => search.value.trim().length >= minLength,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
