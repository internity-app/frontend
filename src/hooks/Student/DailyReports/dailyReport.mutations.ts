import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { StudentDailyReportService } from '@/services/Student/DailyReports/dailyReport.service';
import { saveDownloadedFile } from '@/lib/file';
import type {
  BulkVerifyDailyReportPayload,
  DailyReportExportPdfParams,
  DailyReportPayload,
  UpdateDailyReportPayload,
  VerifyDailyReportPayload,
} from '@/types/Student/DailyReports/dailyReport';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const onError = (error: AxiosError<ApiErrorResponse>) => {
  toast.error(error.response?.data?.message as string);
};

export const useCreateStudentDailyReportMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: DailyReportPayload) => StudentDailyReportService.createDailyReport(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-daily-reports'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError,
  });
};

export const useUpdateStudentDailyReportMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateDailyReportPayload }) =>
      StudentDailyReportService.updateDailyReport(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-daily-reports'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError,
  });
};

export const useDeleteStudentDailyReportMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => StudentDailyReportService.deleteDailyReport(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-daily-reports'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError,
  });
};

export const useVerifyStudentDailyReportMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: VerifyDailyReportPayload }) =>
      StudentDailyReportService.verifyDailyReport(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-daily-reports'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError,
  });
};

export const useBulkVerifyStudentDailyReportsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BulkVerifyDailyReportPayload) => StudentDailyReportService.bulkVerifyDailyReports(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['student-daily-reports'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError,
  });
};

export const useExportStudentDailyReportsPdfMutation = () => {
  return useMutation({
    mutationFn: (params: DailyReportExportPdfParams) => StudentDailyReportService.exportPdf(params),
    onSuccess: (file) => {
      saveDownloadedFile(file);
    },
    onError,
  });
};
