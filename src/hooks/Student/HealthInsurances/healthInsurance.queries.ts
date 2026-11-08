import { useQuery } from '@tanstack/vue-query';
import { StudentHealthInsuranceService } from '@/services/Student/HealthInsurances/healthInsurance.service';
import type { HealthInsuranceFilters } from '@/types/Student/HealthInsurances/healthInsurance';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onQueryError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
  return false;
};

export const useStudentHealthInsurancesQuery = (filters: Ref<HealthInsuranceFilters>) => {
  return useQuery({
    queryKey: ['student-health-insurances', filters],
    queryFn: () => StudentHealthInsuranceService.getHealthInsurances(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: onQueryError,
  });
};

export const useStudentHealthInsuranceDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['student-health-insurances', 'detail', id],
    queryFn: () => StudentHealthInsuranceService.getHealthInsuranceById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: onQueryError,
  });
};
