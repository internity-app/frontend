import { useMutation } from '@tanstack/vue-query';
import { ImportBatchService } from '@/services/School/Imports/importBatch.service';
import { saveDownloadedFile } from '@/lib/download';
import type { ImportErrorFormat } from '@/types/School/Imports/importBatch';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useDownloadImportErrorsMutation = () => {
  return useMutation({
    mutationFn: ({ id, format }: { id: number; format: ImportErrorFormat }) => ImportBatchService.downloadErrors(id, format),
    onSuccess: (file) => {
      saveDownloadedFile(file);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
