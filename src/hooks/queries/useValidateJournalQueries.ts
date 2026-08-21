import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { journalService } from "@/services";
import { DailyReport, WeeklyApproval, QueryParams } from "@/types";
export function useValidateJournalQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<DailyReport>(
    queryKeys.validateJournal(params),
    () => journalService.getDailyReports(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useValidateWeeklyQuery(params?: QueryParams, enabled = true) {
  return usePaginatedQuery<WeeklyApproval>(
    queryKeys.validateWeekly(params),
    () => journalService.getWeeklyValidationList(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}
