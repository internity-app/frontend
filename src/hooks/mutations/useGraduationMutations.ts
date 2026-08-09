import { useMutation, useQueryClient } from "@tanstack/react-query";
import { placementService } from "@/services";
import { toast } from "@/lib/toast";
export function useFinalizeGraduationMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, number | string>({
    mutationFn: async (id: number | string) => {
      return await placementService.finalizeGraduation(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["graduation"] });
      queryClient.invalidateQueries({ queryKey: ["placements"] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
      toast.success("Status kelulusan PKL difinalisasi dan data penempatan diarsipkan.");
    },
  });
}
