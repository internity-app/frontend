import { useMutation, useQueryClient } from "@tanstack/react-query";
import { placementService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { toast } from "@/lib/toast";
import { ApiResponse, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";

export function useFinalizeGraduationMutation() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<null>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      const res = await placementService.finalizeGraduation(id);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.graduation() });
      queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
      toast.success("Status kelulusan PKL difinalisasi dan data penempatan diarsipkan.");
    },
  });
}
