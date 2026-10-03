import { useMutation, useQueryClient } from "@tanstack/react-query";
import { placementsService } from "@/services/school/placementsService";
import { reportsService } from '@/services/school/reportsService';
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, InternshipPlacement, ImportBatchItem, QueryParams, ApiEnvelope } from "@/types";
import { PlacementInput } from "@/schemas/school/placementSchema";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { handleAsyncExport, handleSyncExport } from "@/lib/export";

export function useCreatePlacementMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<InternshipPlacement>, AxiosError<ApiErrorResponse>, PlacementInput>({
    mutationFn: (data: PlacementInput) => placementsService.createPlacement(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
      toast.success("Penempatan siswa berhasil ditambahkan");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useUpdatePlacementMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<InternshipPlacement>, AxiosError<ApiErrorResponse>, { id: number | string; payload: Partial<PlacementInput> }>({
    mutationFn: ({ id, payload }) => placementsService.updatePlacement(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
      queryClient.invalidateQueries({ queryKey: queryKeys.placementDetail(variables.id) });
      toast.success("Penempatan siswa berhasil diperbarui");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDeletePlacementMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<void>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => placementsService.deletePlacement(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
      toast.success("Penempatan siswa berhasil dihapus");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useImportPlacementsMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<ImportBatchItem>, AxiosError<ApiErrorResponse>, { file: File; schoolId?: string | number }>({
    mutationFn: (payload) => placementsService.importPlacements(payload.file, payload.schoolId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
      toast.success("Penempatan siswa berhasil diimpor");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useFinalizeGraduationMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<InternshipPlacement>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: (id: number | string) => placementsService.finalizeGraduation(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
      queryClient.invalidateQueries({ queryKey: queryKeys.placementDetail(id) });
      toast.success("Kelulusan siswa berhasil difinalisasi");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useBatchFinalizeGraduationMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<ApiEnvelope>, AxiosError<ApiErrorResponse>, { placement_ids: (number | string)[], exclude_placement_ids?: (number | string)[] }>({
    mutationFn: (data) => placementsService.batchFinalizeGraduation(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
      toast.success(res.data?.message || "Kelulusan siswa berhasil difinalisasi secara massal");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useDownloadPlacementTemplateMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, void>({
    mutationFn: async () => {
      await handleSyncExport({
        triggerExport: () => placementsService.downloadImportTemplate(),
        successMessage: "Template berhasil diunduh.",
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useExportPlacementsMutation() {
  return useMutation<void, AxiosError<ApiErrorResponse>, { params: QueryParams }>({
    mutationFn: async ({ params }) => {
      const format = params.format as "excel" | "pdf";
      await handleAsyncExport({
        triggerExport: () => reportsService.exportPlacementsReport(params),
        successMessage: `Data penempatan berhasil diekspor ke format ${format ? format.toUpperCase() : 'EXCEL'} dan siap diunduh.`,
        defaultFilename: format === "pdf" ? "data-penempatan.pdf" : "data-penempatan.xlsx",
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
