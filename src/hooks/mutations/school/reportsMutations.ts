import { handleAsyncExport, handleSyncExport } from "@/lib/export";
import { reportsService } from "@/services/school/reportsService";
import { AxiosResponse } from 'axios';
import { ApiErrorResponse, DailyReport, QueryParams } from '@/types';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError } from "axios";
import { DailyReportFormData, JournalValidationFormData } from "@/schemas/student/journalSchema";
import { dailyReportsService } from "@/services";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useExportAttendanceReportMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, QueryParams>({
    mutationFn: async (params) => {
      await handleAsyncExport({
        triggerExport: () => reportsService.exportAttendanceReport(params),
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useExportAssessmentsReportMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, { params?: QueryParams; format: "excel" | "pdf" }>({
    mutationFn: async ({ params, format }) => {
      const fullParams = { ...params, format };
      await handleSyncExport({
        triggerExport: () => reportsService.exportAssessmentsReport(fullParams),
        successMessage: `Berkas rekap nilai (${format.toUpperCase()}) berhasil diekspor.`,
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useExportStudentSummaryMutation() {
  return useMutation<void, Error, number | string>({
    mutationFn: async (id) => {
      await handleAsyncExport({
        triggerExport: () => reportsService.exportStudentSummary(id),
        successMessage: "Berkas laporan nilai siswa sedang dipersiapkan di background.",
      });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useExportFeedbacksReportMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, { params?: QueryParams; format: "excel" | "pdf" }>({
    mutationFn: async ({ params, format }) => {
      const fullParams = { ...params, format };
      await handleSyncExport({
        triggerExport: () => reportsService.exportFeedbacksReport(fullParams),
        defaultFilename: format === "pdf" ? "rekap-feedback.pdf" : "rekap-feedback.xlsx",
        successMessage: `Berkas rekap feedback (${format.toUpperCase()}) berhasil diunduh.`,
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useCreateDailyReportMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<DailyReport>, AxiosError<ApiErrorResponse>, DailyReportFormData>({
    mutationFn: (data) => dailyReportsService.createDailyReport(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      toast.success("Jurnal berhasil dibuat");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdateDailyReportMutation(id: number | string) {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<DailyReport>, AxiosError<ApiErrorResponse>, DailyReportFormData>({
    mutationFn: (data) => dailyReportsService.updateDailyReport(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReportDetail(id) });
      toast.success("Jurnal berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeleteDailyReportMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id) => dailyReportsService.deleteDailyReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      toast.success("Jurnal berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useValidateDailyReportMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<DailyReport>, AxiosError<ApiErrorResponse>, { id: number | string; data: JournalValidationFormData }>({
    mutationFn: async ({ id, data }) => {
      return await dailyReportsService.validateDailyReport(id, data);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.validate() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyReports() });
      if (variables?.id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.dailyReportDetail(variables.id) });
      }
      toast.success("Jurnal berhasil divalidasi");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useExportJournalReportMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, QueryParams>({
    mutationFn: async (params) => {
      await handleAsyncExport({
        triggerExport: () => reportsService.exportJournalReport(params),
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useExportDocumentationsMutation() {
  return useMutation<void, Error, { params: { internship_placement_id?: number | string; class_id?: number | string } }>({
    mutationFn: async ({ params }) => {
      await handleAsyncExport({
        triggerExport: () => reportsService.exportDocumentations(params),
        successMessage: "Berkas zip dokumentasi sedang dipersiapkan di background.",
      });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}
