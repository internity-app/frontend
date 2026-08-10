import { useMutation, useQueryClient } from "@tanstack/react-query";
import { placementService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { InternshipPlacement } from "@/types";

export function useCreatePlacementMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, Partial<InternshipPlacement> & Record<string, unknown>>({
    mutationFn: async (payload: Partial<InternshipPlacement> & Record<string, unknown>) => {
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

  return useMutation<unknown, Error, { id: number | string; payload: Record<string, unknown> }>({
    mutationFn: async ({ id, payload }: { id: number | string; payload: Record<string, unknown> }) => {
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

  return useMutation<unknown, Error, number | string>({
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
