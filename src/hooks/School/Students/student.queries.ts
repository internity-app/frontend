import { useQuery } from '@tanstack/vue-query';
import { StudentService } from '@/services/School/Students/student.service';
import type { StudentFilters } from '@/types/School/Students/student';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useStudentsQuery = (filters: Ref<StudentFilters>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['school-students', filters],
    queryFn: () => StudentService.getStudents(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useStudentDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-students', 'detail', id],
    queryFn: () => StudentService.getStudentById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
