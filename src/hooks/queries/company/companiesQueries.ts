import { useQuery } from "@tanstack/react-query";
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery";
import { companiesService } from "@/services/company/companiesService";
import { queryKeys } from "@/constants/queryKeys";
import { Company, CompanySupervisor, QueryParams } from "@/types";

export function useCompaniesQuery(params?: QueryParams) {
  return usePaginatedQuery<Company>(
    queryKeys.companies(params),
    () => companiesService.getSchoolCompanies(params),
    { placeholderData: (previousData) => previousData },
  );
}

export function useCompanyDetailQuery(id: number | string | null, enabled: boolean = true) {
  return useQuery<Company | null>({
    queryKey: queryKeys.companyDetail(id || 0),
    queryFn: async () => {
      if (!id) return null;
      const res = await companiesService.getSchoolCompanyById(id);
      return (res.data as unknown as Company) || null;
    },
    enabled: Boolean(id) && enabled,
  });
}

export function useCompanySupervisorsQuery(companyId: number | string | null, params?: QueryParams, enabled: boolean = true) {
  return useQuery<CompanySupervisor[]>({
    queryKey: [...queryKeys.staffs(params), "company-supervisors", companyId || 0],
    queryFn: async () => {
      if (!companyId) return [];
      const res = await companiesService.getSchoolCompanySupervisors(companyId, params);
      return res.data?.data || [];
    },
    enabled: Boolean(companyId) && enabled,
  });
}

