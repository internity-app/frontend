import { useQuery } from '@tanstack/vue-query';
import { MyStudentService } from '@/services/Guardian/myStudent.service';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useMyStudentsQuery = () => {
  return useQuery({
    queryKey: ['guardian-my-students'],
    queryFn: MyStudentService.getMyStudents,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
