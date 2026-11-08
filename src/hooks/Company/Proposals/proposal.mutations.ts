import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { CompanyProposalService } from '@/services/Company/Proposals/proposal.service';
import type { RespondCompanyProposalPayload } from '@/types/Company/Proposals/proposal';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useRespondCompanyProposalMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: RespondCompanyProposalPayload }) => CompanyProposalService.respond(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['company-proposals'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
