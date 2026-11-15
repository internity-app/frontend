import { useQuery } from '@tanstack/vue-query';
import { AllocationService } from '@/services/Company/Allocations/allocation.service';
import type { AllocationFilters, AllocationFilterOptionsParams } from '@/types/Company/Allocations/allocation';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useAllocationsQuery = (filters: Ref<AllocationFilters>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['company-allocations', filters],
    queryFn: () => AllocationService.getAllocations(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useAllocationDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['company-allocations', 'detail', id],
    queryFn: () => AllocationService.getAllocationById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useAllocationFilterOptionsQuery = (params: Ref<AllocationFilterOptionsParams>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['company-allocations', 'filter-options', params],
    queryFn: () => AllocationService.getFilterOptions(params.value),
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useAllocationFormOptionsQuery = (companyBranchId: Ref<number | undefined>, companyId?: Ref<number | undefined>) => {
  return useQuery({
    queryKey: ['company-allocations', 'form-options', companyBranchId, companyId],
    queryFn: () => AllocationService.getFormOptions(companyBranchId.value, companyId?.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useAllocationAttendanceLocationsQuery = (placementId: Ref<number | null>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['company-allocations', 'attendance-locations', placementId],
    queryFn: () => AllocationService.getAttendanceLocations(placementId.value as number),
    enabled: () => !!placementId.value && (enabled ? enabled.value : true),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
