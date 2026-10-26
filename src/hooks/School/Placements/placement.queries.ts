import { useQuery } from '@tanstack/vue-query';
import { PlacementService } from '@/services/School/Placements/placement.service';
import type { PlacementFilters } from '@/types/School/Placements/placement';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const usePlacementsQuery = (filters: Ref<PlacementFilters>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['school-placements', filters],
    queryFn: () => PlacementService.getPlacements(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const usePlacementDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-placements', 'detail', id],
    queryFn: () => PlacementService.getPlacementById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const usePlacementFormOptionsQuery = (enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['school-placements', 'form-options'],
    queryFn: () => PlacementService.getFormOptions(),
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useRecommendedCompaniesQuery = (majorId: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-placements', 'recommended-companies', majorId],
    queryFn: () => PlacementService.getRecommendedCompanies(majorId.value as number),
    enabled: () => !!majorId.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const usePlacementFilterOptionsQuery = (enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['school-placements', 'filter-options'],
    queryFn: () => PlacementService.getFilterOptions(),
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
