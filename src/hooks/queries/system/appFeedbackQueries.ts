import { useQuery } from "@tanstack/react-query";
import { appFeedbackService } from "@/services/system/appFeedbackService";
import { queryKeys } from "@/constants/queryKeys";
import { AppFeedback, AppFeedbackQueryParams, PaginatedMeta } from "@/types";

export function useAppFeedbacksQuery(params?: AppFeedbackQueryParams, enabled = true) {
  return useQuery<{ data: AppFeedback[]; meta?: PaginatedMeta }>({
    queryKey: queryKeys.appFeedbacks(params),
    queryFn: async () => {
      const res = await appFeedbackService.getFeedbacks(params);
      return res.data;
    },
    enabled,
  });
}

export function useAppFeedbackDetailQuery(id: number | string | null, enabled = true) {
  return useQuery<AppFeedback>({
    queryKey: queryKeys.appFeedbackDetail(id ?? ""),
    queryFn: async () => {
      if (!id) throw new Error("ID feedback wajib disertakan");
      const res = await appFeedbackService.getFeedbackById(id);
      return res.data;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useUserAppFeedbacksQuery(params?: AppFeedbackQueryParams, enabled = true) {
  return useQuery<{ data: AppFeedback[]; meta?: PaginatedMeta }>({
    queryKey: queryKeys.userAppFeedbacks(params),
    queryFn: async () => {
      const res = await appFeedbackService.getUserFeedbacks(params);
      return res.data;
    },
    enabled,
  });
}

export function useUserAppFeedbackDetailQuery(id: number | string | null, enabled = true) {
  return useQuery<AppFeedback>({
    queryKey: queryKeys.userAppFeedbackDetail(id ?? ""),
    queryFn: async () => {
      if (!id) throw new Error("ID feedback wajib disertakan");
      const res = await appFeedbackService.getUserFeedbackById(id);
      return res.data;
    },
    enabled: Boolean(id) && enabled,
  });
}



