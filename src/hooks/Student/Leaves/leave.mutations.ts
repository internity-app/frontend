import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { StudentLeaveService } from '@/services/Student/Leaves/leave.service';
import type { BulkVerifyLeavePayload, LeavePayload, UpdateLeavePayload, VerifyLeavePayload } from '@/types/Student/Leaves/leave';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
};

const invalidateRelated = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ['student-leaves'] });
  queryClient.invalidateQueries({ queryKey: ['student-schedules'] });
  queryClient.invalidateQueries({ queryKey: ['dashboard'] });
};

export const useCreateStudentLeaveMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: LeavePayload) => StudentLeaveService.createLeave(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError,
  });
};

export const useUpdateStudentLeaveMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateLeavePayload }) => StudentLeaveService.updateLeave(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError,
  });
};

export const useDeleteStudentLeaveMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => StudentLeaveService.deleteLeave(id),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError,
  });
};

export const useBulkVerifyStudentLeavesMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BulkVerifyLeavePayload) => StudentLeaveService.bulkVerifyLeaves(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError,
  });
};

export const useVerifyStudentLeaveMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: VerifyLeavePayload }) => StudentLeaveService.verifyLeave(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError,
  });
};
