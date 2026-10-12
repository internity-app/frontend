import { useMutation } from '@tanstack/vue-query';
import { TracerStudyService } from '@/services/School/TracerStudy/tracerStudy.service';
import type {
  AlumniArchiveExportPayload,
  TracerStudyFilters,
} from '@/types/School/TracerStudy/tracerStudy';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';
import { saveDownloadedFile as saveFile } from '@/lib/download';

// Respons berupa file (bukan JSON), sehingga tidak ada `message` sukses dari backend; unduhan browser menjadi umpan baliknya.
export const useExportTracerStudyMutation = () => {
  return useMutation({
    mutationFn: (filters: Omit<TracerStudyFilters, 'page' | 'per_page'>) => TracerStudyService.exportTracerStudies(filters),
    onSuccess: (file) => {
      saveFile(file);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};

export const useExportAlumniArchiveMutation = () => {
  return useMutation({
    mutationFn: (payload: AlumniArchiveExportPayload) => TracerStudyService.exportArchiveZip(payload),
    onSuccess: (file) => {
      saveFile(file);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
