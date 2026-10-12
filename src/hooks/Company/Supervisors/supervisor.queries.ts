import { useQuery } from '@tanstack/vue-query';
import { SupervisorService } from '@/services/Company/Supervisors/supervisor.service';
import type { SupervisorFilters } from '@/types/Company/Supervisors/supervisor';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useSupervisorsQuery = (filters: Ref<SupervisorFilters>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['company-supervisors', filters],
    queryFn: () => SupervisorService.getSupervisors(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useSupervisorDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['company-supervisors', 'detail', id],
    queryFn: () => SupervisorService.getSupervisorById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
