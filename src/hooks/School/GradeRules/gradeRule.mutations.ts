import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { GradeRuleService } from '@/services/School/GradeRules/gradeRule.service';
import type { GradeRulePayload } from '@/types/School/GradeRules/gradeRule';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

export const useCreateGradeRuleMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (payload: GradeRulePayload) => GradeRuleService.createGradeRule(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-grade-rules'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useUpdateGradeRuleMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<GradeRulePayload> }) => 
      GradeRuleService.updateGradeRule(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-grade-rules'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useDeleteGradeRuleMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: number) => GradeRuleService.deleteGradeRule(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-grade-rules'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
