import { feedbacksService } from "@/services/school/feedbacksService";
import { feedbacksService as schoolFeedbacksService } from "@/services/school/feedbacksService";
import { feedbacksService as companyFeedbacksService } from "@/services/company/feedbacksService";
import { reportsService } from "@/services/school/reportsService";


import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { Feedback, FeedbackResponse, QueryParams } from "@/types";

export function useSchoolFeedbackResponsesQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<FeedbackResponse>(
    ["feedback-responses", params],
    () => reportsService.getAdminSchoolFeedbackResponses(params),
    { enabled },
  );
}

export function useAdminSchoolFeedbackResponseDetailQuery(
  id: number | string | null,
  enabled = true,
) {
  return useQuery<FeedbackResponse | null>({
    queryKey: ["admin-feedback-response", id],
    queryFn: async () => {
      if (!id) return null;
      const res = await feedbacksService.getAdminSchoolFeedbackResponseById(id);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}

export function useFeedbacksQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<Feedback>(
    queryKeys.feedbacks(params),
    () => schoolFeedbacksService.getSchoolFeedbacks(params),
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
      const res = await schoolFeedbacksService.getSchoolFeedbackById(id);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}

export function useFeedbackReportsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<Feedback>(
    queryKeys.feedbackReports(params),
    () => schoolFeedbacksService.getSchoolFeedbacks(params),
    { enabled },
  );
}

export function useCompanyFeedbackDetailQuery(
  id: number | string | null,
  params?: QueryParams,
  enabled = true,
) {
  return useQuery<Feedback | null>({
    queryKey: queryKeys.companyFeedbackDetail(id ?? "", params),
    queryFn: async () => {
      if (!id) return null;
      const res = await companyFeedbacksService.getCompanyFeedbackResponseById(id, params);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}

export function useSchoolFeedbackSupervisorDetailQuery(
  id: number | string | null,
  params?: QueryParams,
  enabled = true,
) {
  return useQuery<Feedback | null>({
    queryKey: queryKeys.schoolFeedbackSupervisorDetail(id ?? "", params),
    queryFn: async () => {
      if (!id) return null;
      const res = await feedbacksService.getSchoolFeedbackResponseById(id, params);
      return res.data || null;
    },
    enabled: enabled && Boolean(id),
  });
}

export function useCompanyFeedbackResponsesQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<Feedback>(
    queryKeys.companyFeedbackResponses(params),
    () => companyFeedbacksService.getCompanyFeedbackResponses(params),
    { enabled },
  );
}

export function useSchoolAvailableFeedbacksQuery(
  params?: QueryParams,
  enabled = true,
) {
  return usePaginatedQuery<Feedback>(
    queryKeys.schoolFeedbackResponses(params),
    () => schoolFeedbacksService.getSchoolFeedbackResponses(params),
    { enabled },
  );
}



