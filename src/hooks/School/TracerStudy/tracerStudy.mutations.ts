import { useMutation } from '@tanstack/vue-query';
import { TracerStudyService } from '@/services/School/TracerStudy/tracerStudy.service';
import type {
  AlumniArchiveExportPayload,
  TracerStudyFilters,
} from '@/types/School/TracerStudy/tracerStudy';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import { toast } from '@/lib/toast';
import { i18n } from '@/lib/plugins/i18n';
import { useJobTrackerStore } from '@/lib/stores/jobTracker';
import { saveDownloadedFile as saveFile } from '@/lib/file';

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
  const jobStore = useJobTrackerStore();

  return useMutation({
    mutationFn: (payload: AlumniArchiveExportPayload) => TracerStudyService.exportArchiveZip(payload),
    onSuccess: (res) => {
      toast.success(res.message);
      if (res.data?.id) {
        jobStore.addJob(res.data.id, 'export', i18n.global.t('layout.jobs.titles.alumniArchiveExport'));
      }
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
    }
  });
};
