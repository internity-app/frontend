import { useQuery } from '@tanstack/vue-query';
import { toValue, type MaybeRefOrGetter } from 'vue';
import { SchoolProfileService } from '@/services/School/Profile/schoolProfile.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useSchoolProfileQuery = (enabled: MaybeRefOrGetter<boolean> = true) => {
  return useQuery({
    queryKey: ['school-profile'],
    queryFn: () => SchoolProfileService.getProfile(),
    enabled: () => toValue(enabled),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
