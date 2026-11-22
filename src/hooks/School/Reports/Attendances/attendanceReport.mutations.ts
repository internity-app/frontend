import { useMutation } from '@tanstack/vue-query';
import { AttendanceReportService } from '@/services/School/Reports/Attendances/attendanceReport.service';
import type { AttendanceReportExportParams } from '@/types/School/Reports/Attendances/attendanceReport';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';
import { i18n } from '@/lib/plugins/i18n';
import { useJobTrackerStore } from '@/lib/stores/jobTracker';

export const useExportAttendanceReportMutation = () => {
  const jobStore = useJobTrackerStore();

  return useMutation({
    mutationFn: (params: AttendanceReportExportParams) => AttendanceReportService.exportAttendanceReports(params),
    onSuccess: (res) => {
      toast.success(res.message);
      if (res.data?.id) {
        jobStore.addJob(res.data.id, 'export', i18n.global.t('layout.jobs.titles.attendanceReportExport'));
      }
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    },
  });
};
