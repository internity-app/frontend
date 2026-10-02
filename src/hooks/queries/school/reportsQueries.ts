import { reportsService } from "@/services/school/reportsService";

import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { AssessmentReport, AttendanceReport, FeedbackReport, InternshipPlacement, JournalReport, QueryParams } from '@/types';
import { placementsService } from '@/services';


export function useFeedbackReportsQuery(schoolFeedbackId: number | string, enabled = true) {
  return useQuery<FeedbackReport>({
    queryKey: queryKeys.feedbackReports({ school_feedback_id: schoolFeedbackId }),
    queryFn: async () => {
      const response = await reportsService.getFeedbackReports(schoolFeedbackId);
      return response.data;
    },
    enabled: enabled && Boolean(schoolFeedbackId),
  });
}

export function useAssessmentReportQuery(
  placementId: number | string,
  enabled = true,
) {
  return useQuery<AssessmentReport>({
    queryKey: queryKeys.assessmentReport(placementId),
    queryFn: async () => {
      const res = await reportsService.getAssessmentReport(placementId);
      return res.data || null;
    },
    enabled: enabled && !!placementId,
  });
}

export function useGradeSummaryQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<InternshipPlacement>(
    queryKeys.gradeSummary(params),
    () => placementsService.getPlacements(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useAttendanceReportQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<AttendanceReport>(
    queryKeys.attendanceReport(params),
    () => reportsService.getAttendanceReport(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useJournalReportQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<JournalReport>(
    queryKeys.journalReport(params),
    () => reportsService.getJournalReport(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}



