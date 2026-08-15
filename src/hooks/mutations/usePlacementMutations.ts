import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { placementService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { ApiErrorResponse, StorePlacementPayload, UpdatePlacementPayload } from "@/types";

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
