import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { feedbackService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Feedback } from "@/types";

export function useFeedbacksQuery(params?: Record<string, unknown>, enabled = true) {
  return usePaginatedQuery<Feedback>(
    queryKeys.feedbacks(params),
    () => feedbackService.getSchoolFeedbacks(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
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

// Tambahan fallback query untuk mengisi form:
export function useCompanyFeedbackDetailFallbackQuery(id: number | string | null, enabled = true) {
  return useQuery({
    queryKey: ["companyFeedbackDetailFallback", id],
    queryFn: async () => {
      if (!id) return null;
      try {
        const res = await feedbackService.getCompanyFeedbackResponseById(id);
        return res.data?.data?.id ? res.data.data : res.data;
      } catch {
        const resFallback = await feedbackService.getSchoolFeedbackById(id);
        return resFallback.data?.data?.id ? resFallback.data.data : resFallback.data;
      }
    },
    enabled: enabled && Boolean(id),
  });
}

export function useSchoolFeedbackResponseDetailFallbackQuery(id: number | string | null, enabled = true) {
  return useQuery({
    queryKey: ["schoolFeedbackResponseDetailFallback", id],
    queryFn: async () => {
      if (!id) return null;
      try {
        const res = await feedbackService.getSchoolFeedbackResponseById(id);
        return res.data?.data?.id ? res.data.data : res.data;
      } catch {
        const resFallback = await feedbackService.getSchoolFeedbackById(id);
        return resFallback.data?.data?.id ? resFallback.data.data : resFallback.data;
      }
    },
    enabled: enabled && Boolean(id),
  });
}
