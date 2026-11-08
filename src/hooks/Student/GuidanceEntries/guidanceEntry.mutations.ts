import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { StudentGuidanceEntryService } from '@/services/Student/GuidanceEntries/guidanceEntry.service';
import { saveDownloadedFile } from '@/lib/file';
import type {
  GuidanceEntryPayload,
  GuidanceReportTitlePayload,
  UpdateGuidanceEntryPayload,
} from '@/types/Student/GuidanceEntries/guidanceEntry';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
};

export const useCreateStudentGuidanceEntryMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: GuidanceEntryPayload) => StudentGuidanceEntryService.createEntry(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-guidance-entries'] });
    },
    onError,
  });
};

export const useUpdateStudentGuidanceEntryMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateGuidanceEntryPayload }) => StudentGuidanceEntryService.updateEntry(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-guidance-entries'] });
    },
    onError,
  });
};

export const useDeleteStudentGuidanceEntryMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => StudentGuidanceEntryService.deleteEntry(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-guidance-entries'] });
    },
    onError,
  });
};

export const useUpdateStudentGuidanceReportTitleMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: GuidanceReportTitlePayload) => StudentGuidanceEntryService.updateReportTitle(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-guidance-entries'] });
    },
    onError,
  });
};

export const useExportStudentGuidancePdfMutation = () => {
  return useMutation({
    mutationFn: (placementId?: number) => StudentGuidanceEntryService.exportPdf(placementId),
    onSuccess: (file) => {
      saveDownloadedFile(file);
    },
    onError,
  });
};
