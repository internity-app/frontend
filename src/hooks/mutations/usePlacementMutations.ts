import { useMutation, useQueryClient } from "@tanstack/react-query";
import { placementService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { InternshipPlacement } from "@/types";

export function useCreatePlacementMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<InternshipPlacement> & Record<string, unknown>) => {
      const res = await placementService.createPlacement(payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Penempatan siswa PKL berhasil ditambahkan");
      queryClient.invalidateQueries({ queryKey: ["placements"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdatePlacementMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) => {
      const res = await placementService.updatePlacement(id, payload);
      return res.data;
    },
    onSuccess: (_, variables) => {
      toast.success("Data penempatan siswa PKL berhasil diperbarui");
      queryClient.invalidateQueries({ queryKey: ["placements"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.placementDetail(Number(variables.id)) });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeletePlacementMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      const res = await placementService.deletePlacement(id);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Penempatan siswa PKL berhasil dihapus");
      queryClient.invalidateQueries({ queryKey: ["placements"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
