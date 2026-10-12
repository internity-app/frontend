import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { AcademicService } from '@/services/School/Academic/academic.service';
import { toast } from '@/lib/toast';
import type {
  CreateAcademicYearPayload,
  UpdateAcademicYearPayload,
  CreateInternshipPeriodPayload,
  UpdateInternshipPeriodPayload
} from '@/types/School/Academic/academic';
import type { ApiErrorResponse } from '@/types/api';
import type { AxiosError } from 'axios';

// Academic Year mutations
export const useCreateAcademicYearMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateAcademicYearPayload) => AcademicService.createAcademicYear(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['academic-years'] });
      queryClient.invalidateQueries({ queryKey: ['academic-years-list'] });
      // Baris periode PKL menampilkan nama tahun ajaran
      queryClient.invalidateQueries({ queryKey: ['internship-periods'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useUpdateAcademicYearMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateAcademicYearPayload }) =>
      AcademicService.updateAcademicYear(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['academic-years'] });
      queryClient.invalidateQueries({ queryKey: ['academic-years-list'] });
      // Baris periode PKL menampilkan nama tahun ajaran
      queryClient.invalidateQueries({ queryKey: ['internship-periods'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useDeleteAcademicYearMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => AcademicService.deleteAcademicYear(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['academic-years'] });
      queryClient.invalidateQueries({ queryKey: ['academic-years-list'] });
      // Baris periode PKL menampilkan nama tahun ajaran
      queryClient.invalidateQueries({ queryKey: ['internship-periods'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

// Internship Period mutations
export const useCreateInternshipPeriodMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateInternshipPeriodPayload) => AcademicService.createInternshipPeriod(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['internship-periods'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useUpdateInternshipPeriodMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateInternshipPeriodPayload }) =>
      AcademicService.updateInternshipPeriod(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['internship-periods'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};

export const useDeleteInternshipPeriodMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => AcademicService.deleteInternshipPeriod(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['internship-periods'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  });
};
