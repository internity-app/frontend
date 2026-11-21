import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { ImportBatchService } from '@/services/School/Imports/importBatch.service';
import { saveDownloadedFile } from '@/lib/file';
import type { DownloadImportReportParams } from '@/types/School/Imports/importBatch';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useDownloadImportReportMutation = () => {
  return useMutation({
    mutationFn: ({ id, ...params }: { id: number } & DownloadImportReportParams) => ImportBatchService.downloadReport(id, params),
    onSuccess: (file) => {
      saveDownloadedFile(file);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useCancelImportBatchMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => ImportBatchService.cancelImportBatch(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['importBatches'] });
      queryClient.invalidateQueries({ queryKey: ['importBatch'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
