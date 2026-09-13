import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError, AxiosResponse } from "axios";
import { placementService } from "@/services/placementService";
import { assessmentService } from "@/services/assessmentService";
import { queryKeys } from "@/constants/queryKeys";
import { handleAsyncExport, handleSyncExport } from "@/lib/export";
import { ApiErrorResponse, InternshipPlacement, StorePlacementPayload, UpdatePlacementPayload, ImportBatchItem, QueryParams } from "@/types";

export function useCreatePlacementMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: InternshipPlacement }>, AxiosError<ApiErrorResponse>, StorePlacementPayload>({
    mutationFn: async (payload: StorePlacementPayload) => {
      return await placementService.createPlacement(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
    },
  });
}

export function useUpdatePlacementMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ data: InternshipPlacement }>, AxiosError<ApiErrorResponse>, { id: number | string; payload: UpdatePlacementPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: UpdatePlacementPayload }) => {
      return await placementService.updatePlacement(id, payload);
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.placementDetail(Number(variables.id)) });
    },
  });
}

export function useDeletePlacementMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<{ message?: string }>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await placementService.deletePlacement(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
    },
  });
}

export function useImportPlacementsMutation() {
  return useMutation<AxiosResponse<ImportBatchItem>, AxiosError<ApiErrorResponse>, File>({
    mutationFn: async (file: File) => {
      return await placementService.importPlacements(file);
    },
    onSuccess: () => {
    },
  });
}

export function useExportDocumentationsMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, { internship_placement_id?: number | string; class_id?: number | string }>({
    mutationFn: async (params) => {
      return await handleAsyncExport({
        triggerExport: () => placementService.exportDocumentations(params),
      });
    },
  });
}

export function useExportStudentSummaryMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (studentId) => {
      return await handleSyncExport({
        triggerExport: () =>
          assessmentService.exportAssessmentsReport({
            format: "pdf",
            student_id: studentId,
          }),
        defaultFilename: `laporan_nilai_${studentId}.pdf`,
        successMessage: "Laporan Nilai PDF berhasil diunduh.",
      });
    },
  });
}

export function useExportPlacementsMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, { params?: QueryParams; format: "excel" | "pdf" }>({
    mutationFn: async ({ params, format }) => {
      const fullParams = { ...params, format };
      await handleSyncExport({
        triggerExport: () => placementService.exportPlacementsReport(fullParams),
        successMessage: `Data penempatan magang (${format.toUpperCase()}) berhasil diunduh.`,
      });
    },
  });
}

export function useDownloadPlacementTemplateMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, void>({
    mutationFn: async () => {
      await handleSyncExport({
        triggerExport: () => placementService.downloadImportTemplate(),
        defaultFilename: "template_import_penempatan.xlsx",
        successMessage: "Template impor berhasil diunduh.",
      });
    },
  });
}
