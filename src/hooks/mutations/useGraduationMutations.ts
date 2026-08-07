import { useMutation, useQueryClient } from "@tanstack/react-query";
import { placementService } from "@/services";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useFinalizeGraduationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number | string) => {
      return await placementService.finalizeGraduation(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["graduation"] });
      queryClient.invalidateQueries({ queryKey: ["placements"] });
      toast.success("Status kelulusan PKL difinalisasi dan data penempatan diarsipkan.");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err));
    },
  });
}
