import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { queryKeys } from "@/constants/queryKeys";
import { journalService } from "@/services";
import { DailyReport, WeeklyApproval } from "@/types";
export function useValidateJournalQuery(params?: Record<string, unknown>, enabled = true) {
  return usePaginatedQuery<DailyReport>(
    queryKeys.validateJournal(params),
    () => journalService.getJournalValidationList(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}

export function useValidateWeeklyQuery(params?: Record<string, unknown>, enabled = true) {
  return usePaginatedQuery<WeeklyApproval>(
    queryKeys.validateWeekly(params),
    () => journalService.getWeeklyValidationList(params),
    { enabled, placeholderData: (previousData) => previousData }
  );
}
