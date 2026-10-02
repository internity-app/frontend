import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import { companyInvitationsService, CompanyInvitation } from "@/services/company/companyInvitationsService";
import { QueryParams, PaginatedResponse, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { queryKeys } from "@/constants/queryKeys";

export function useSchoolCompanyInvitationsQuery(
  params: QueryParams & { school_id?: string | number },
  options?: Omit<UseQueryOptions<PaginatedResponse<CompanyInvitation>, AxiosError<ApiErrorResponse>>, "queryKey" | "queryFn">
) {
  return useQuery<PaginatedResponse<CompanyInvitation>, AxiosError<ApiErrorResponse>>({
    queryKey: [...queryKeys.companies(), "invitations", params],
    queryFn: async () => {
      const res = await companyInvitationsService.getInvitations(params);
      return res.data;
    },
    placeholderData: (previousData) => previousData,
    ...options,
  });
}
