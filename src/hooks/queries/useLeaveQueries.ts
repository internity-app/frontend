import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { leaveService } from "@/services";
import { PaginatedResponse, ApiErrorResponse, QueryParams } from "@/types";
import { Leave } from "@/types/attendance";
import { AxiosError } from "axios";

export const useLeavesQuery = (params?: QueryParams) => {
  return useQuery<PaginatedResponse<Leave>, AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.leaves(params),
    queryFn: async () => {
      const { data } = await leaveService.getPaginatedLeaves(params);
      return data;
    },
  });
};

export const useLeaveDetailQuery = (id: number | string) => {
  return useQuery<Leave, AxiosError<ApiErrorResponse>>({
    queryKey: [...queryKeys.leaves(), id],
    queryFn: async () => {
      const { data } = await leaveService.getLeaveById(id);
      return data;
    },
    enabled: !!id,
  });
};
