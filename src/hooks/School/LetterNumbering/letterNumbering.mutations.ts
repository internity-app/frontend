import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { LetterNumberingService } from '@/services/School/LetterNumbering/letterNumbering.service';
import type { GenerateLetterNumberPayload, LetterNumberingFormatPayload } from '@/types/School/LetterNumbering/letterNumbering';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';

const useFormatMutationHandlers = () => {
  const queryClient = useQueryClient();

  return {
    onSuccess: (res: { message: string }) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['school-letter-numbering-formats'] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  };
};

export const useCreateLetterNumberingFormatMutation = () => {
  return useMutation({
    mutationFn: (payload: LetterNumberingFormatPayload) => LetterNumberingService.createFormat(payload),
    ...useFormatMutationHandlers()
  });
};

export const useUpdateLetterNumberingFormatMutation = () => {
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: LetterNumberingFormatPayload }) => LetterNumberingService.updateFormat(id, payload),
    ...useFormatMutationHandlers()
  });
};

export const useGenerateLetterNumberMutation = () => {
  return useMutation({
    mutationFn: (payload: GenerateLetterNumberPayload) => LetterNumberingService.generateNumber(payload),
    ...useFormatMutationHandlers()
  });
};

export const useDeleteLetterNumberingFormatMutation = () => {
  return useMutation({
    mutationFn: (id: number) => LetterNumberingService.deleteFormat(id),
    ...useFormatMutationHandlers()
  });
};
