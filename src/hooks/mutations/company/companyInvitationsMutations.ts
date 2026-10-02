import { useMutation, useQueryClient } from "@tanstack/react-query";
import { companyInvitationsService } from "@/services/company/companyInvitationsService";
import { queryKeys } from "@/constants/queryKeys";
import { AxiosResponse, AxiosError } from "axios";
import { ApiErrorResponse } from "@/types";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export function useDispatchSchoolCompanyInvitationsMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, { invitationIds?: number[], schoolId?: string | number }>({
    mutationFn: (payload) => companyInvitationsService.dispatchInvitations(payload.invitationIds, payload.schoolId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
      toast.success("Undangan berhasil dikirim");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}

export function useResendSchoolCompanyInvitationMutation() {
  const queryClient = useQueryClient();
  return useMutation<AxiosResponse<unknown>, AxiosError<ApiErrorResponse>, { id: number | string, schoolId?: string | number }>({
    mutationFn: ({ id, schoolId }) => companyInvitationsService.resendInvitation(id, schoolId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companies() });
      toast.success("Undangan berhasil dikirim ulang");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    }
  });
}
