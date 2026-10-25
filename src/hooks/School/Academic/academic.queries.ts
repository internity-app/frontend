import { useQuery } from '@tanstack/vue-query';
import { AcademicService } from '@/services/School/Academic/academic.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { Ref } from 'vue';
import type { AcademicYearFilters } from '@/types/School/Academic/academic';

export const useAcademicYearDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['academic-years', 'detail', id],
    queryFn: () => AcademicService.getAcademicYearById(id.value as number),
    enabled: () => id.value !== null,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useInternshipPeriodDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['internship-periods', 'detail', id],
    queryFn: () => AcademicService.getInternshipPeriodById(id.value as number),
    enabled: () => id.value !== null,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useAcademicYearsQuery = (filters: Ref<Record<string, string | number>>) => {
  return useQuery({
    queryKey: ['academic-years', filters],
    queryFn: () => AcademicService.getAcademicYears(filters.value),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useInternshipPeriodsQuery = (filters: Ref<Record<string, string | number>>) => {
  return useQuery({
    queryKey: ['internship-periods', filters],
    queryFn: () => AcademicService.getInternshipPeriods(filters.value),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useAcademicYearsListQuery = (filters: Ref<AcademicYearFilters>) => {
  return useQuery({
    queryKey: ['academic-years-list', filters],
    queryFn: () => AcademicService.getAcademicYears(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
