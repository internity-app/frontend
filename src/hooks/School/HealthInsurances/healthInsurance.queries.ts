import { useQuery } from '@tanstack/vue-query';
import { SchoolHealthInsuranceService } from '@/services/School/HealthInsurances/healthInsurance.service';
import type { SchoolHealthInsuranceFilters } from '@/types/School/HealthInsurances/healthInsurance';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useSchoolHealthInsurancesQuery = (filters: Ref<SchoolHealthInsuranceFilters>) => {
  return useQuery({
    queryKey: ['school-health-insurances', filters],
    queryFn: () => SchoolHealthInsuranceService.getHealthInsurances(filters.value),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};
