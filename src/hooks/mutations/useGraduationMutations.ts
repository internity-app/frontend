import { useMutation, useQueryClient } from "@tanstack/react-query";
import { placementService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
export function useFinalizeGraduationMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, number | string>({
    mutationFn: async (id: number | string) => {
      return await placementService.finalizeGraduation(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.graduation() });
      queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
      toast.success("Status kelulusan PKL difinalisasi dan data penempatan diarsipkan.");
    },
  });
}
