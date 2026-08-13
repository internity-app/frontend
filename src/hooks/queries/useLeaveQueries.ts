import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { leaveService } from "@/services";
import { Leave, PaginatedResponse, ApiError } from "@/types";

export const useLeavesQuery = (params?: Record<string, unknown>) => {
  return useQuery<PaginatedResponse<Leave>, ApiError>({
    queryKey: queryKeys.leaves(params),
    queryFn: async () => {
      const { data } = await leaveService.getPaginatedLeaves(params);
      return data;
    },
  });
};

export const useLeaveDetailQuery = (id: number | string) => {
  return useQuery<Leave, ApiError>({
    queryKey: [...queryKeys.leaves(), id],
    queryFn: async () => {
      const { data } = await leaveService.getLeaveById(id);
      return data;
    },
    enabled: !!id,
  });
};
