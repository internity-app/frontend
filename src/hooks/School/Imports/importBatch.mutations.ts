import { useMutation } from '@tanstack/vue-query';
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
