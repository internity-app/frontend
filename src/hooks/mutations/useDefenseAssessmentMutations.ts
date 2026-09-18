import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assessmentService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosError, AxiosResponse } from "axios";
import { SchoolAssessment, ApiErrorResponse, SchoolAssessmentPayload, QueryParams } from "@/types";
import { handleSyncExport, handleAsyncExport } from "@/lib/export";

export function useCreateDefenseAssessmentMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolAssessment>, AxiosError<ApiErrorResponse>, SchoolAssessmentPayload>({
    mutationFn: async (payload: SchoolAssessmentPayload) => {
      return await assessmentService.createSchoolAssessment(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.defenseAssessments() });
    },
  });
}

export function useUpdateDefenseAssessmentMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<SchoolAssessment>, AxiosError<ApiErrorResponse>, { id: number | string; payload: SchoolAssessmentPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: SchoolAssessmentPayload }) => {
      return await assessmentService.updateSchoolAssessment(id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.defenseAssessments() });
    },
  });
}

export function useExportAssessmentsReportMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, { params?: QueryParams; format: "excel" | "pdf" }>({
    mutationFn: async ({ params, format }) => {
      const fullParams = { ...params, format };
      await handleSyncExport({
        triggerExport: () => assessmentService.exportAssessmentsReport(fullParams),
        successMessage: `Berkas rekap nilai (${format.toUpperCase()}) berhasil diekspor.`,
      });
    },
  });
}

export function useExportStudentSummaryMutation() {
  return useMutation<void, Error, number | string>({
    mutationFn: async (id) => {
      await handleAsyncExport({
        triggerExport: () => assessmentService.exportStudentSummary(id),
        successMessage: "Berkas laporan nilai siswa sedang dipersiapkan di background.",
      });
    },
    onError: (error) => {
      import("@/lib/toast").then(({ toast }) => {
        toast.error(error.message || "Gagal memulai ekspor rapor siswa.");
      });
    },
  });
}

