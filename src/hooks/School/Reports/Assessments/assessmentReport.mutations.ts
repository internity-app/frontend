import { useMutation } from '@tanstack/vue-query';
import type { AxiosError } from 'axios';
import { AssessmentReportService } from '@/services/School/Reports/Assessments/assessmentReport.service';
import type { AssessmentExportParams } from '@/types/School/Reports/Assessments/assessmentReport';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';
import { useJobTrackerStore } from '@/stores/jobTracker';

const onMutationError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
};

export const useExportAssessmentReportMutation = () => {
  const jobStore = useJobTrackerStore();

  return useMutation({
    mutationFn: (params: AssessmentExportParams) => AssessmentReportService.exportAssessmentReport(params),
    onSuccess: (res) => {
      toast.success(res.message);
      if (res.data?.id) {
        jobStore.addJob(res.data.id, 'export', 'Ekspor Laporan Penilaian');
      }
    },
    onError: onMutationError,
  });
};

export const useExportStudentSummaryMutation = () => {
  const jobStore = useJobTrackerStore();

  return useMutation({
    mutationFn: (studentId: number) => AssessmentReportService.exportStudentSummary(studentId),
    onSuccess: (res) => {
      toast.success(res.message);
      if (res.data?.id) {
        jobStore.addJob(res.data.id, 'export', 'Ringkasan Siswa (PDF)');
      }
    },
    onError: onMutationError,
  });
};
