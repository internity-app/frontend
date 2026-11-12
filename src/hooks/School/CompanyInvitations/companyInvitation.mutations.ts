import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { CompanyInvitationService } from '@/services/School/CompanyInvitations/companyInvitation.service';
import type { BulkCompanyInvitationsPayload, DispatchCompanyInvitationsPayload } from '@/types/School/CompanyInvitations/companyInvitation';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useDispatchCompanyInvitationsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: DispatchCompanyInvitationsPayload) => CompanyInvitationService.dispatchInvitations(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-company-invitations'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useCancelCompanyInvitationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => CompanyInvitationService.cancelInvitation(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-company-invitations'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useBulkResendCompanyInvitationsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BulkCompanyInvitationsPayload) => CompanyInvitationService.bulkResendInvitations(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-company-invitations'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useBulkCancelCompanyInvitationsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BulkCompanyInvitationsPayload) => CompanyInvitationService.bulkCancelInvitations(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-company-invitations'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useResendCompanyInvitationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => CompanyInvitationService.resendInvitation(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-company-invitations'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
