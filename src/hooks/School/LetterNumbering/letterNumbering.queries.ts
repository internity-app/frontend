import { useQuery, keepPreviousData } from '@tanstack/vue-query';
import { LetterNumberingService } from '@/services/School/LetterNumbering/letterNumbering.service';
import type { Ref } from 'vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { LetterNumberingFormatFilters, LetterNumberingPreviewPayload } from '@/types/School/LetterNumbering/letterNumbering';
import { toast } from '@/lib/toast';

export const useLetterNumberingFormatsQuery = (filters: Ref<LetterNumberingFormatFilters>) => {
  return useQuery({
    queryKey: ['school-letter-numbering-formats', 'list', filters],
    queryFn: () => LetterNumberingService.getFormats(filters.value),
    placeholderData: keepPreviousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

export const useLetterNumberingFormatDetailQuery = (id: Ref<number | null>) => {
  return useQuery({
    queryKey: ['school-letter-numbering-formats', 'detail', id],
    queryFn: () => LetterNumberingService.getFormatById(id.value as number),
    enabled: () => !!id.value,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

/** Preview memakai POST tetapi tidak mengubah data, jadi dibaca sebagai query yang aktif bila pola terisi. */
export const useLetterNumberingPreviewQuery = (payload: Ref<LetterNumberingPreviewPayload>) => {
  return useQuery({
    queryKey: ['school-letter-numbering-formats', 'preview', payload],
    queryFn: () => LetterNumberingService.previewFormat(payload.value),
    enabled: () => payload.value.format_pattern.trim() !== '',
    placeholderData: keepPreviousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};
