import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { SchoolClassService } from '@/services/School/Classes/schoolClass.service';
import { toast } from '@/lib/toast';
import type { CreateSchoolClassPayload, UpdateSchoolClassPayload } from '@/types/School/Classes/schoolClass';
import type { ApiErrorResponse } from '@/types/api';
import type { AxiosError } from 'axios';

export const useCreateSchoolClassMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateSchoolClassPayload) => SchoolClassService.createClass(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-classes'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useUpdateSchoolClassMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateSchoolClassPayload }) =>
      SchoolClassService.updateClass(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-classes'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useDeleteSchoolClassMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => SchoolClassService.deleteClass(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-classes'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};
