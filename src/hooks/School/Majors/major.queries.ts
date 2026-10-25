import { useQuery } from '@tanstack/vue-query';
import { MajorService } from '@/services/School/Majors/major.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { Ref } from 'vue';
import type { MajorFilters } from '@/types/School/Majors/major';

export const useMajorDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-majors', 'detail', id],
    queryFn: () => MajorService.getMajorById(id.value as number),
    enabled: () => id.value !== null,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useSchoolMajorsQuery = (filters: Ref<Record<string, string | number>>) => {
  return useQuery({
    queryKey: ['school-majors', filters],
    queryFn: () => MajorService.getMajors(filters.value),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useSchoolMajorsListQuery = (enabled?: Ref<boolean>, filters?: Ref<MajorFilters>) => {
  return useQuery({
    queryKey: ['school-majors-list', filters ?? 'all'],
    queryFn: () => MajorService.getMajors(filters?.value ?? { per_page: 100 }),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
