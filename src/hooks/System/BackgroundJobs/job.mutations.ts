import { useMutation } from '@tanstack/vue-query';
import { JobTrackingService } from '@/services/System/BackgroundJobs/job.service';
import { saveDownloadedFile } from '@/lib/file';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export const useDownloadExportMutation = () => {
  return useMutation({
    mutationFn: (id: number) => JobTrackingService.downloadExport(id),
    onSuccess: (file) => {
      saveDownloadedFile(file);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
