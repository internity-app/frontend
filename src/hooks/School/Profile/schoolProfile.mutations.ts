import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { SchoolProfileService } from '@/services/School/Profile/schoolProfile.service';
import { toast } from '@/lib/toast';
import type { UpdateSchoolProfilePayload } from '@/types/School/Profile/schoolProfile';
import type { ApiErrorResponse } from '@/types/api';
import type { AxiosError } from 'axios';

export const useUpdateSchoolProfileMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateSchoolProfilePayload) => SchoolProfileService.updateProfile(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-profile'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};
