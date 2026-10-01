import { AxiosError } from 'axios';
import { reportsService } from "@/services/school/reportsService";
import { reportsService as companyReportsService } from "@/services/company/reportsService";
import { dailyReportsService } from "@/services/student/dailyReportsService";
import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { ApiErrorResponse, AssessmentReport, AttendanceReport, DailyReport, FeedbackReport, InternshipPlacement, JournalReport, QueryParams } from '@/types';
import { placementsService } from '@/services';

export function useCompanyAttendanceReportQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<AttendanceReport>(
    queryKeys.companyAttendanceReports(params),
    () => companyReportsService.getCompanyAttendanceReport(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyDailyReportQuery(
  params?: QueryParams,
  enabled: boolean = true,
) {
  return usePaginatedQuery<DailyReport>(
    queryKeys.companyDailyReports(params),
    () => companyReportsService.getCompanyDailyReport(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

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

export function useDailyReportsQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<DailyReport>(
    queryKeys.dailyReports(params),
    () => dailyReportsService.getDailyReports(params),
    { enabled },
  );
}

export function useDailyReportDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery<DailyReport | null, AxiosError<ApiErrorResponse>>({
    queryKey: queryKeys.dailyReportDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await dailyReportsService.getDailyReportDetail(id);
      return res.data || null;
    },
    enabled: Boolean(id) && enabled
  });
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
    () => companyReportsService.getCompanyDailyReport(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}



