import { useQuery } from '@tanstack/vue-query';
import { StudentGuidanceEntryService } from '@/services/Student/GuidanceEntries/guidanceEntry.service';
import { useOwnActivePlacementsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
import type { ActivePlacementOption } from '@/hooks/Student/Placements/ownPlacement.queries';
import { useAuthStore } from '@/lib/stores/auth';
import type { GuidanceEntry, GuidanceEntryFilters } from '@/types/Student/GuidanceEntries/guidanceEntry';
import { computed } from 'vue';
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

export const useGuidanceEntryLock = () => {
  const { options: endedPlacements } = useAuthStore().hasPermission('placements:read')
    ? useOwnActivePlacementsQuery(['Completed', 'Cancelled', 'Dropped'])
    : { options: computed<ActivePlacementOption[]>(() => []) };

  return (entry: GuidanceEntry) => entry.is_signed
    || !!entry.journal?.is_signed
    || endedPlacements.value.some((option) => option.placementId === entry.internship_placement_id);
};
