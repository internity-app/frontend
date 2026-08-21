import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { feedbackService } from "@/services";
import { queryKeys } from "@/constants/queryKeys";
import { Feedback, QueryParams } from "@/types";

export function useFeedbacksQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<Feedback>(
    queryKeys.feedbacks(params),
    () => feedbackService.getSchoolFeedbacks(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useFeedbackDetailQuery(
  id: number | string | null,
  enabled = true,
) {
  return useQuery<Feedback | null>({
    queryKey: queryKeys.feedbackDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await feedbackService.getSchoolFeedbackById(id);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}

export function useFeedbackReportsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<Feedback>(
    queryKeys.feedbackReports(params),
    () => feedbackService.getFeedbackReports(params),
    { enabled },
  );
}

export function useCompanyFeedbackDetailFallbackQuery(
  id: number | string | null,
  enabled = true,
) {
  return useQuery<Feedback | null>({
    queryKey: queryKeys.companyFeedbackDetailFallback(id as number | string),
    queryFn: async () => {
      if (!id) return null;
      try {
        const res = await feedbackService.getCompanyFeedbackResponseById(id);
        return res.data || null;
      } catch {
        const resFallback = await feedbackService.getSchoolFeedbackById(id);
        return resFallback.data || null;
      }
    },
    enabled: enabled && Boolean(id),
  });
}

export function useSchoolFeedbackResponseDetailFallbackQuery(
  id: number | string | null,
  enabled = true,
) {
  return useQuery<Feedback | null>({
    queryKey: queryKeys.schoolFeedbackResponseDetailFallback(
      id as number | string,
    ),
    queryFn: async () => {
      if (!id) return null;
      try {
        const res = await feedbackService.getSchoolFeedbackResponseById(id);
        return res.data || null;
      } catch {
        const resFallback = await feedbackService.getSchoolFeedbackById(id);
        return resFallback.data || null;
      }
    },
    enabled: enabled && Boolean(id),
  });
}
