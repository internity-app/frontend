import { useQuery } from '@tanstack/vue-query';
import { SchoolProfileService } from '@/services/School/Profile/schoolProfile.service';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useSchoolProfileQuery = () => {
  return useQuery({
    queryKey: ['school-profile'],
    queryFn: () => SchoolProfileService.getProfile(),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
