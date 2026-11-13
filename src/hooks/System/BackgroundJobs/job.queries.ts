import { useIntervalFn } from '@vueuse/core';
import { useQuery, useQueryClient } from '@tanstack/vue-query';
import { toast } from '@/lib/toast';
import { unref, type Ref } from 'vue';
import { useJobTrackerStore } from '@/stores/jobTracker';
import { JobTrackingService } from '@/services/System/BackgroundJobs/job.service';
import { isTransientRequestError } from '@/lib/http';
import type { ExportBatchFilters, ImportBatch, TrackedJob } from '@/types/System/BackgroundJobs/job';
import type { ApiErrorResponse } from '@/types/api';
import type { AxiosError } from 'axios';

const POLL_INTERVAL_MS = 5000;

export const useExportHistoryQuery = (filters: Ref<ExportBatchFilters>) => {
  return useQuery({
    queryKey: ['exportHistory', filters],
    queryFn: () => JobTrackingService.getExports(unref(filters)),
    placeholderData: (previousData) => previousData,
    throwOnError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(error.response?.data?.message as string);
      return false;
    }
  });
};

const IMPORT_QUERY_KEYS: Record<string, string[]> = {
  students: ['school-students'],
  school_users: ['school-supervisors', 'users'],
  companies: ['school-companies', 'school-companies-directory'],
};

/** Impor berjalan di latar belakang, jadi tabel baru perlu dimuat ulang setelah batch selesai. */
export const useRefreshImportedData = () => {
  const queryClient = useQueryClient();

  return (importType: string) => {
    queryClient.invalidateQueries({ queryKey: ['importBatches'] });
    (IMPORT_QUERY_KEYS[importType] ?? []).forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
  };
};

export const useJobStatusPolling = () => {
  const jobStore = useJobTrackerStore();
  const refreshImportedData = useRefreshImportedData();

  const pollJob = async (job: TrackedJob) => {
    try {
      const res = job.type === 'export'
        ? await JobTrackingService.getExportStatus(job.id)
        : await JobTrackingService.getImportStatus(job.id);
      const data = res.data;
      if (!data) return;
      if (job.type === 'import' && data.status === 'completed') {
        refreshImportedData((data as ImportBatch).type);
      }
      jobStore.updateJobProgress(job.id, job.type, {
        progress: data.progress_percentage,
        status: data.status === 'pending' ? 'processing' : data.status,
        details: data
      });
    } catch (error) {
      /** Pekerjaannya tetap berjalan di backend, jadi 429 atau gangguan jaringan cukup dilewati dan dicoba lagi di putaran berikutnya. */
      if (isTransientRequestError(error)) return;
      jobStore.updateJobProgress(job.id, job.type, {
        status: 'failed',
        errorMessage: (error as AxiosError<ApiErrorResponse>).response?.data?.message,
      });
    }
  };

  const { pause, resume } = useIntervalFn(async () => {
    const processingJobs = jobStore.activeJobs.filter(j => j.status === 'processing');
    if (processingJobs.length === 0) {
      pause();
      return;
    }
    await Promise.all(processingJobs.map(pollJob));
  }, POLL_INTERVAL_MS, { immediate: false });

  jobStore.$subscribe(() => {
    if (jobStore.activeJobs.some(j => j.status === 'processing')) resume();
    else pause();
  });

  return { jobStore };
};
