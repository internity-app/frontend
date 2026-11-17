import { useQuery } from '@tanstack/vue-query';
import { SkillProgramService } from '@/services/School/SkillPrograms/skillProgram.service';
import { toast } from '@/lib/toast';
import type { ApiErrorResponse } from '@/types/api';
import type { SkillProgramFilters } from '@/types/School/SkillPrograms/skillProgram';
import type { AxiosError } from 'axios';
import type { Ref } from 'vue';

export const useSkillProgramsQuery = (filters: Ref<SkillProgramFilters>, enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['school-skill-programs', filters],
    queryFn: () => SkillProgramService.getSkillPrograms(filters.value),
    enabled: () => (enabled ? enabled.value : true),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};

export const useSkillProgramDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-skill-programs', 'detail', id],
    queryFn: () => SkillProgramService.getSkillProgramById(id.value as number),
    enabled: () => id.value !== null,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};

export const useSkillProgramOptionsQuery = (enabled?: Ref<boolean>) => {
  return useQuery({
    queryKey: ['school-skill-programs-options'],
    queryFn: () => SkillProgramService.getSkillProgramOptions(),
    enabled: () => (enabled ? enabled.value : true),
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    },
  });
};
