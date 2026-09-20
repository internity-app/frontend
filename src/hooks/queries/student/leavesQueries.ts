import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { leavesService } from "@/services/student/leavesService";
import { PaginatedResponse, ApiErrorResponse, QueryParams } from "@/types";
import { Leave } from "@/types";
import { AxiosError } from "axios";

export const useLeavesQuery = (params?: QueryParams) => {
  return useQuery<PaginatedResponse<Leave>, AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.leaves(params),
    queryFn: async () => {
      const { data } = await leavesService.getPaginatedLeaves(params);
      return data;
    },
  });
};

export const useLeaveDetailQuery = (id: number | string | null, enabled: boolean = true) => {
  return useQuery<Leave | null, AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.leaveDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await leavesService.getLeaveById(id);
      return (res.data as unknown as Leave) || null;
    },
    enabled: Boolean(id) && enabled,
  });
};

