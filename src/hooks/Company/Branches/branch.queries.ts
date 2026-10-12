import { useQuery } from '@tanstack/vue-query';
import { BranchService } from '@/services/Company/Branches/branch.service';
import { CompanyService } from '@/services/School/Companies/company.service';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useBranchesQuery = (filters: Ref<BranchFilters>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['company-branches', filters],
    queryFn: () => BranchService.getBranches(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useBranchDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['company-branches', 'detail', id],
    queryFn: () => BranchService.getBranchById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

/**
 * Opsi perusahaan untuk filter/form (hanya untuk akun non-perusahaan).
 * Memakai GET school/companies yang butuh `companies:read`, sehingga dipanggil hanya saat `enabled` true.
 */
export const useCompanyOptionsQuery = (enabled: Ref<boolean>) => {
  return useQuery({
    queryKey: ['company-branch-company-options'],
    queryFn: () => CompanyService.getCompanies({ per_page: 100 }),
    enabled: () => enabled.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
