import { useQuery } from '@tanstack/vue-query';
import { SchoolClassService } from '@/services/School/Classes/schoolClass.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { Ref } from 'vue';

export const useSchoolClassDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-classes', 'detail', id],
    queryFn: () => SchoolClassService.getClassById(id.value as number),
    enabled: () => id.value !== null,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useSchoolClassesQuery = (filters: Ref<Record<string, string | number>>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['school-classes', filters],
    queryFn: () => SchoolClassService.getClasses(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
