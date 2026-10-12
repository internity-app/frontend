import { useQuery } from '@tanstack/vue-query';
import { GradeRuleService } from '@/services/School/GradeRules/gradeRule.service';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

// Backend tidak mendukung filter/paginasi: ambil sekali, filter di view
export const useGradeRulesQuery = () => {
  return useQuery({
    queryKey: ['school-grade-rules', 'list'],
    queryFn: () => GradeRuleService.getGradeRules(),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useGradeRuleDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-grade-rules', 'detail', id],
    queryFn: () => GradeRuleService.getGradeRuleById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
