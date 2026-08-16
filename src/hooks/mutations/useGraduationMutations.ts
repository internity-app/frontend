import { useMutation, useQueryClient } from "@tanstack/react-query";
import { placementService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { ApiResponse, ApiErrorResponse } from "@/types";
import { AxiosError, AxiosResponse } from "axios";

export function useFinalizeGraduationMutation() {
  const queryClient = useQueryClient();

  return useMutation<AxiosResponse<ApiResponse<null>>, AxiosError<ApiErrorResponse>, number | string>({
    mutationFn: async (id: number | string) => {
      return await placementService.finalizeGraduation(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.graduation() });
      queryClient.invalidateQueries({ queryKey: queryKeys.placements() });
      queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    },
  });
}
