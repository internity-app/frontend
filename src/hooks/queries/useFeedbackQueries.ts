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
  return useQuery<Feedback | null>({
    queryKey: queryKeys.feedbackDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const res = await feedbackService.getSchoolFeedbackById(id);
      return res.data;
    },
    enabled: enabled && Boolean(id),
  });
}

export function useFeedbackReportsQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery<Record<string, unknown>[]>({
    queryKey: queryKeys.feedbackReports(params),
    queryFn: async () => {
      const res = await feedbackService.getFeedbackReports(params);
      return res.data;
    },
    enabled,
  });
}

// Tambahan fallback query untuk mengisi form:
export function useCompanyFeedbackDetailFallbackQuery(id: number | string | null, enabled = true) {
  return useQuery<Feedback | null>({
    queryKey: queryKeys.companyFeedbackDetailFallback(id as (number | string)),
    queryFn: async () => {
      if (!id) return null;
      try {
        const res = await feedbackService.getCompanyFeedbackResponseById(id);
        return res.data;
      } catch {
        const resFallback = await feedbackService.getSchoolFeedbackById(id);
        return resFallback.data;
      }
    },
    enabled: enabled && Boolean(id),
  });
}

export function useSchoolFeedbackResponseDetailFallbackQuery(id: number | string | null, enabled = true) {
  return useQuery<Feedback | null>({
    queryKey: queryKeys.schoolFeedbackResponseDetailFallback(id as (number | string)),
    queryFn: async () => {
      if (!id) return null;
      try {
        const res = await feedbackService.getSchoolFeedbackResponseById(id);
        return res.data;
      } catch {
        const resFallback = await feedbackService.getSchoolFeedbackById(id);
        return resFallback.data;
      }
    },
    enabled: enabled && Boolean(id),
  });
}
