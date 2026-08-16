import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError, AxiosResponse } from "axios";
import { placementService } from "@/services/placementService";
import { assessmentService } from "@/services/assessmentService";
import { queryKeys } from "@/constants/queryKeys";
import { handleAsyncExport } from "@/lib/export";
import { ApiErrorResponse, StorePlacementPayload, UpdatePlacementPayload, ImportBatchItem } from "@/types";

export function useCreatePlacementMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, StorePlacementPayload>({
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

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, { id: number | string; payload: UpdatePlacementPayload }>({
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

  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, number | string>({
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
      // Polling is handled by ImportPlacementModal
    },
  });
}

export function useExportDocumentationsMutation() {
  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, { internship_placement_id?: number | string; class_id?: number | string }>({
    mutationFn: async (params) => {
      return await handleAsyncExport({
        triggerExport: () => placementService.exportDocumentations(params),
      }) as unknown as AxiosResponse<void>;
    },
  });
}

export function useExportStudentSummaryMutation() {
  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (studentId) => {
      return await handleAsyncExport({
        triggerExport: () => assessmentService.exportStudentSummary(studentId),
      }) as unknown as AxiosResponse<void>;
    },
  });
}
