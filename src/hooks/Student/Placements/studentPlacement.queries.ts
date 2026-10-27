import { useQuery } from '@tanstack/vue-query';
import { StudentPlacementService } from '@/services/Student/Placements/studentPlacement.service';
import type { StudentPlacementFilters } from '@/types/Student/Placements/studentPlacement';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useStudentPlacementsQuery = (filters: Ref<StudentPlacementFilters>) => {
  return useQuery({
    queryKey: ['student-placements', filters],
    queryFn: () => StudentPlacementService.getPlacements(filters.value),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
