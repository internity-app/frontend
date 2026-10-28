import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { PlacementProposalService } from '@/services/School/PlacementProposals/placementProposal.service';
import type { CreatePlacementProposalPayload, ProposalDispositionPayload } from '@/types/School/PlacementProposals/placementProposal';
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

export const useGenerateProposalLetterMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, templateId }: { id: number; templateId: number }) => PlacementProposalService.generateLetter(id, templateId),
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
