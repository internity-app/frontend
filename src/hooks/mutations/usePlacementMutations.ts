import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { placementService } from "@/services/placementService";
import { assessmentService } from "@/services/assessmentService";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { handleAsyncExport } from "@/lib/export";
import { ApiErrorResponse, StorePlacementPayload, UpdatePlacementPayload, ImportBatchItem } from "@/types";

export function useCreatePlacementMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, StorePlacementPayload>({
    mutationFn: async (payload: StorePlacementPayload) => {
      const res = await placementService.createPlacement(payload);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Penempatan siswa PKL berhasil ditambahkan");
      await queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
    },
  });
}

export function useUpdatePlacementMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, { id: number | string; payload: UpdatePlacementPayload }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: UpdatePlacementPayload }) => {
      const res = await placementService.updatePlacement(id, payload);
      return res.data;
    },
    onSuccess: async (_, variables) => {
      toast.success("Data penempatan siswa PKL berhasil diperbarui");
      await queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
      await queryClient.invalidateQueries({ queryKey: queryKeys.placementDetail(Number(variables.id)) });
    },
  });
}

export function useDeletePlacementMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await placementService.deletePlacement(id);
      return res.data;
    },
    onSuccess: async () => {
      toast.success("Penempatan siswa PKL berhasil dihapus");
      await queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
    },
  });
}

export function useImportPlacementsMutation() {
  return useMutation<{ data: ImportBatchItem }, AxiosError<ApiErrorResponse>, File>({
    mutationFn: async (file: File) => {
      const res = await placementService.importPlacements(file);
      return res.data;
    },
    onSuccess: () => {
      // Polling is handled by ImportPlacementModal
    },
  });
}

export function useExportDocumentationsMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, { internship_placement_id?: number | string; class_id?: number | string }>({
    mutationFn: async (params) => {
      await handleAsyncExport({
        triggerExport: () => placementService.exportDocumentations(params),
      });
    },
  });
}

export function useExportStudentSummaryMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (studentId) => {
      await handleAsyncExport({
        triggerExport: () => assessmentService.exportStudentSummary(studentId),
      });
    },
  });
}
