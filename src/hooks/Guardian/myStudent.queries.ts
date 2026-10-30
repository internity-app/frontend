import { useQuery } from '@tanstack/vue-query';
import { MyStudentService } from '@/services/Guardian/myStudent.service';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';
import type { Ref } from 'vue';

export const useMyStudentsQuery = (enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['guardian-my-students'],
    queryFn: MyStudentService.getMyStudents,
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
