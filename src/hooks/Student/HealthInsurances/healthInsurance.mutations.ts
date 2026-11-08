import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { StudentHealthInsuranceService } from '@/services/Student/HealthInsurances/healthInsurance.service';
import type { HealthInsurancePayload, UpdateHealthInsurancePayload } from '@/types/Student/HealthInsurances/healthInsurance';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onError = (error: AxiosError<ApiErrorResponse>) => {
  if (error.response?.status !== 422) {
    toast.error(error.response?.data?.message as string);
  }
};

const onDeleteError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
};

const invalidateRelated = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ['student-health-insurances'] });
  queryClient.invalidateQueries({ queryKey: ['school-health-insurances'] });
};

export const useCreateStudentHealthInsuranceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: HealthInsurancePayload) => StudentHealthInsuranceService.createHealthInsurance(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError,
  });
};

export const useUpdateStudentHealthInsuranceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateHealthInsurancePayload }) => StudentHealthInsuranceService.updateHealthInsurance(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError,
  });
};

export const useDeleteStudentHealthInsuranceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => StudentHealthInsuranceService.deleteHealthInsurance(id),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError: onDeleteError,
  });
};
