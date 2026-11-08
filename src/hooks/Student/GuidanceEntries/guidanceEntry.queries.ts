import { useQuery } from '@tanstack/vue-query';
import { StudentGuidanceEntryService } from '@/services/Student/GuidanceEntries/guidanceEntry.service';
import type { GuidanceEntryFilters } from '@/types/Student/GuidanceEntries/guidanceEntry';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useStudentGuidanceEntriesQuery = (filters: Ref<GuidanceEntryFilters>) => {
  return useQuery({
    queryKey: ['student-guidance-entries', filters],
    queryFn: () => StudentGuidanceEntryService.getEntries(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useStudentGuidanceEntryDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['student-guidance-entries', 'detail', id],
    queryFn: () => StudentGuidanceEntryService.getEntryById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: onQueryError,
  });
};
