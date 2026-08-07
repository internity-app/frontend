import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { journalService } from "@/services";

export function useValidateJournalQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.validateJournal(params),
    queryFn: async () => {
      const res = await journalService.getJournalValidationList(params);
      return res.data;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

export function useValidateWeeklyQuery(params?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.validateWeekly(params),
    queryFn: async () => {
      const res = await journalService.getWeeklyValidationList(params);
      return res.data;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}
