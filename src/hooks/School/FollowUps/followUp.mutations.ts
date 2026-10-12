import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { FollowUpService } from '@/services/School/FollowUps/followUp.service';
import type { FollowUpPayload, FollowUpUpdatePayload } from '@/types/School/FollowUps/followUp';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCreateFollowUpMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (payload: FollowUpPayload) => FollowUpService.createFollowUp(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-follow-ups'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateFollowUpMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: FollowUpUpdatePayload }) => 
      FollowUpService.updateFollowUp(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-follow-ups'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteFollowUpMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: number) => FollowUpService.deleteFollowUp(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-follow-ups'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
