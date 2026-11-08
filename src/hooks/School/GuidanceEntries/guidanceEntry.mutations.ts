import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { SchoolGuidanceEntryService } from '@/services/School/GuidanceEntries/guidanceEntry.service';
import { saveDownloadedFile } from '@/lib/file';
import type {
  BatchSignGuidanceEntriesPayload,
  SchoolReportTitlePayload,
  SignGuidanceEntryPayload,
} from '@/types/School/GuidanceEntries/guidanceEntry';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
};

export const useSignSchoolGuidanceEntryMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: SignGuidanceEntryPayload }) => SchoolGuidanceEntryService.signEntry(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-guidance-entries'] });
    },
    onError,
  });
};

export const useBatchSignSchoolGuidanceEntriesMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BatchSignGuidanceEntriesPayload) => SchoolGuidanceEntryService.batchSign(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-guidance-entries'] });
    },
    onError,
  });
};

export const useSignSchoolGuidanceJournalMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (placementId: number) => SchoolGuidanceEntryService.signJournal(placementId),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-guidance-entries'] });
    },
    onError,
  });
};

export const useUpdateSchoolGuidanceReportTitleMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ placementId, payload }: { placementId: number; payload: SchoolReportTitlePayload }) =>
      SchoolGuidanceEntryService.updateReportTitle(placementId, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-guidance-entries'] });
    },
    onError,
  });
};

export const useExportSchoolGuidancePdfMutation = () => {
  return useMutation({
    mutationFn: (placementId: number) => SchoolGuidanceEntryService.exportPdf(placementId),
    onSuccess: (file) => {
      saveDownloadedFile(file);
    },
    onError,
  });
};
