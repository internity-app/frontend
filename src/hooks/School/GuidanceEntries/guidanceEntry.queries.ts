import { useQuery } from '@tanstack/vue-query';
import { SchoolGuidanceEntryService } from '@/services/School/GuidanceEntries/guidanceEntry.service';
import type { SchoolGuidanceEntryFilters } from '@/types/School/GuidanceEntries/guidanceEntry';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useSchoolGuidanceEntriesQuery = (filters: Ref<SchoolGuidanceEntryFilters>) => {
  return useQuery({
    queryKey: ['school-guidance-entries', filters],
    queryFn: () => SchoolGuidanceEntryService.getEntries(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useSchoolGuidanceEntryDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-guidance-entries', 'detail', id],
    queryFn: () => SchoolGuidanceEntryService.getEntryById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: onQueryError,
  });
};
