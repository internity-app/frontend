import { useMutation, useQueryClient } from "@tanstack/react-query";
import { placementsService } from "@/services/school/placementsService";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse, InternshipPlacement, ImportBatchItem, QueryParams } from "@/types";
import { PlacementInput } from "@/schemas/school/placementSchema";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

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
  return useMutation<AxiosResponse<ImportBatchItem>, AxiosError<ApiErrorResponse>, File>({
    mutationFn: (file: File) => placementsService.importPlacements(file),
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

export function useDownloadPlacementTemplateMutation() {
  return useMutation<AxiosResponse<Blob>, AxiosError<ApiErrorResponse>, void>({
    mutationFn: () => placementsService.downloadImportTemplate(),
    onSuccess: () => {},
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

import { reportsService } from '@/services/school/reportsService';
export function useExportPlacementsMutation() {
  return useMutation<AxiosResponse<Blob>, AxiosError<ApiErrorResponse>, { params: QueryParams }>({
    mutationFn: ({ params }) => reportsService.exportPlacementsReport(params),
    onSuccess: () => {},
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
