import { useMutation } from '@tanstack/vue-query';
import { DailyReportService } from '@/services/School/Reports/DailyReports/dailyReport.service';
import type { DailyReportExportParams, DailyReportZipParams } from '@/types/School/Reports/DailyReports/dailyReport';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';
import { saveDownloadedFile } from '@/lib/file';
import { i18n } from '@/lib/plugins/i18n';
import { useJobTrackerStore } from '@/lib/stores/jobTracker';

export const useExportDailyReportsMutation = () => {
  const jobStore = useJobTrackerStore();

  return useMutation({
    mutationFn: (params: DailyReportExportParams) => DailyReportService.exportDailyReports(params),
    onSuccess: (res) => {
      toast.success(res.message);
      if (res.data?.id) {
        jobStore.addJob(res.data.id, 'export', i18n.global.t('layout.jobs.titles.dailyReportExport'));
      }
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};

export const useExportDailyReportsZipMutation = () => {
  return useMutation({
    mutationFn: (params: DailyReportZipParams) => DailyReportService.exportDailyReportsZip(params),
    onSuccess: (file) => {
      saveDownloadedFile(file);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message ?? i18n.global.t('ui.download.interrupted'));
    },
  });
};
