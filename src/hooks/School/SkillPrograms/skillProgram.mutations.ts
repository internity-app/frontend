import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { SkillProgramService } from '@/services/School/SkillPrograms/skillProgram.service';
import { toast } from '@/lib/toast';
import type { ApiErrorResponse } from '@/types/api';
import type { CreateSkillProgramPayload, UpdateSkillProgramPayload } from '@/types/School/SkillPrograms/skillProgram';
import type { AxiosError } from 'axios';

const invalidateRelated = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ['school-skill-programs'] });
  queryClient.invalidateQueries({ queryKey: ['school-skill-programs-options'] });
  queryClient.invalidateQueries({ queryKey: ['school-majors'] });
  queryClient.invalidateQueries({ queryKey: ['school-majors-list'] });
  queryClient.invalidateQueries({ queryKey: ['school-classes'] });
};

const onError = (error: AxiosError<ApiErrorResponse>) => {
  if (error.response?.data?.message) {
    toast.error(error.response.data.message);
  }
};

export const useCreateSkillProgramMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateSkillProgramPayload) => SkillProgramService.createSkillProgram(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError,
  });
};

export const useUpdateSkillProgramMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateSkillProgramPayload }) =>
      SkillProgramService.updateSkillProgram(id, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError,
  });
};

export const useDeleteSkillProgramMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => SkillProgramService.deleteSkillProgram(id),
    onSuccess: (res) => {
      toast.success(res.message);
      invalidateRelated(queryClient);
    },
    onError,
  });
};
