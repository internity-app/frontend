import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { PlacementProposalService } from '@/services/School/PlacementProposals/placementProposal.service';
import type { BulkPlacementProposalPayload, CreatePlacementProposalPayload, ProposalDispositionPayload } from '@/types/School/PlacementProposals/placementProposal';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCreatePlacementProposalMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreatePlacementProposalPayload) => PlacementProposalService.createProposal(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-placement-proposals'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useCreateBulkPlacementProposalMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BulkPlacementProposalPayload) => PlacementProposalService.createBulkProposals(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-placement-proposals'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUploadProposalLetterMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, file }: { id: number; file: File }) => PlacementProposalService.uploadLetter(id, file),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-placement-proposals'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useReceiveProposalMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, proposalNumber }: { id: number; proposalNumber: string | null }) => PlacementProposalService.receiveProposal(id, proposalNumber),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-placement-proposals'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useRejectProposalMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => PlacementProposalService.rejectProposal(id, reason),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-placement-proposals'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useSendProposalToCompanyMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => PlacementProposalService.sendToCompany(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-placement-proposals'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUploadProposalReplyLetterMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, file }: { id: number; file: File }) => PlacementProposalService.uploadReplyLetter(id, file),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-placement-proposals'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

/**
 * Menerima siswa membuat penempatan aktif, jadi daftar penempatan ikut disegarkan.
 */
export const useUpdateProposalDispositionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ studentEntryId, payload }: { studentEntryId: number; payload: ProposalDispositionPayload }) =>
      PlacementProposalService.updateDisposition(studentEntryId, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-placement-proposals'] });
      queryClient.invalidateQueries({ queryKey: ['school-placements'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
