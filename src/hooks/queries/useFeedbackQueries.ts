import { useQuery } from "@tanstack/react-query";
import { feedbackService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";

export function useFeedbacksQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.feedbacks(params),
    queryFn: async () => {
      const res = await feedbackService.getSchoolFeedbacks(params);
      return res.data;
    },
    enabled,
  });
}

export function useFeedbackDetailQuery(id: number | string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.feedbackDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await feedbackService.getSchoolFeedbackById(id);
      return res.data?.data || res.data;
    },
    enabled: enabled && Boolean(id),
  });
}
