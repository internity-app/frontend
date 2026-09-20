import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { branchesService } from "@/services/company/branchesService";
import { queryKeys } from "@/constants/queryKeys";
import { CompanyBranch, QueryParams } from "@/types";

export function useCompanyBranchesQuery(params?: QueryParams, enabled: boolean = true) {
  return usePaginatedQuery<CompanyBranch>(
    queryKeys.branches(params),
    () => branchesService.getBranches(params),
    { enabled, placeholderData: (previousData) => previousData },
  );
}

export function useCompanyBranchDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery<CompanyBranch | null>({
    queryKey: queryKeys.branchDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await branchesService.getBranchById(id);
      return (res.data as unknown as CompanyBranch) || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

