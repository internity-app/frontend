import { useMutation } from '@tanstack/vue-query';
import { AuditLogService } from '@/services/System/AuditLogs/auditLog.service';
import { toast } from '@/lib/toast';
import { i18n } from '@/lib/plugins/i18n';
import { useJobTrackerStore } from '@/lib/stores/jobTracker';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { AuditLogExportParams } from '@/types/System/AuditLogs/auditLog';

export const useExportAuditLogsMutation = () => {
  const jobStore = useJobTrackerStore();

  return useMutation({
    mutationFn: (params: AuditLogExportParams) => AuditLogService.exportAuditLogs(params),
    onSuccess: (res) => {
      toast.success(res.message);
      if (res.data?.id) {
        jobStore.addJob(res.data.id, 'export', i18n.global.t('layout.jobs.titles.auditLogExport'));
      }
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
