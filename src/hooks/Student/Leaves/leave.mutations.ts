import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { StudentLeaveService } from '@/services/Student/Leaves/leave.service';
import type { BulkVerifyLeavePayload, LeaveExportParams, LeavePayload, UpdateLeavePayload, VerifyLeavePayload } from '@/types/Student/Leaves/leave';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';
import { i18n } from '@/lib/plugins/i18n';
import { useJobTrackerStore } from '@/lib/stores/jobTracker';

export const useExportLeavesMutation = () => {
  const jobStore = useJobTrackerStore();

  return useMutation({
    mutationFn: (params: LeaveExportParams) => StudentLeaveService.exportLeaves(params),
    onSuccess: (res) => {
      toast.success(res.message);
      if (res.data?.id) {
        jobStore.addJob(res.data.id, 'export', i18n.global.t('layout.jobs.titles.leaveRecapExport'));
      }
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

const onError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
};

const invalidateRelated = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ['student-leaves'] });
  queryClient.invalidateQueries({ queryKey: ['student-attendances'] });
  queryClient.invalidateQueries({ queryKey: ['student-schedules'] });
  queryClient.invalidateQueries({ queryKey: ['dashboard'] });
};

export const useCreateStudentLeaveMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: LeavePayload) => StudentLeaveService.createLeave(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-leaves'] });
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
      queryClient.invalidateQueries({ queryKey: ['student-leaves'] });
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
