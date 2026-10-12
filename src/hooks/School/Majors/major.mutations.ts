import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { MajorService } from '@/services/School/Majors/major.service';
import { toast } from '@/lib/toast';
import type { CreateMajorPayload, UpdateMajorPayload } from '@/types/School/Majors/major';
import type { ApiErrorResponse } from '@/types/api';
import type { AxiosError } from 'axios';

export const useCreateMajorMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateMajorPayload) => MajorService.createMajor(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-majors'] });
      queryClient.invalidateQueries({ queryKey: ['school-majors-list'] });
      // Baris kelas menampilkan nama/kode jurusan
      queryClient.invalidateQueries({ queryKey: ['school-classes'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useUpdateMajorMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateMajorPayload }) =>
      MajorService.updateMajor(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-majors'] });
      queryClient.invalidateQueries({ queryKey: ['school-majors-list'] });
      // Baris kelas menampilkan nama/kode jurusan
      queryClient.invalidateQueries({ queryKey: ['school-classes'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useDeleteMajorMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => MajorService.deleteMajor(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-majors'] });
      queryClient.invalidateQueries({ queryKey: ['school-majors-list'] });
      // Baris kelas menampilkan nama/kode jurusan
      queryClient.invalidateQueries({ queryKey: ['school-classes'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};
