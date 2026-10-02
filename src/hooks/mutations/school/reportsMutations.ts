import { handleAsyncExport } from "@/lib/export";
import { reportsService } from "@/services/school/reportsService";
import { ApiErrorResponse, QueryParams } from '@/types';
import { useMutation } from "@tanstack/react-query";
import { AxiosError } from "axios";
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
      await handleAsyncExport({
        triggerExport: () => reportsService.exportAssessmentsReport(fullParams),
        successMessage: `Berkas rekap nilai (${format.toUpperCase()}) berhasil diekspor dan siap diunduh.`,
        defaultFilename: format === "pdf" ? "rekap-nilai.pdf" : "rekap-nilai.xlsx",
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
      await handleAsyncExport({
        triggerExport: () => reportsService.exportFeedbacksReport(fullParams),
        defaultFilename: format === "pdf" ? "rekap-feedback.pdf" : "rekap-feedback.xlsx",
        successMessage: `Berkas rekap feedback (${format.toUpperCase()}) berhasil diekspor dan siap diunduh.`,
      });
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
