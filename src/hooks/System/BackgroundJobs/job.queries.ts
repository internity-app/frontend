import { useIntervalFn } from '@vueuse/core';
import { useQueryClient } from '@tanstack/vue-query';
import { useJobTrackerStore } from '@/stores/jobTracker';
import { JobTrackingService } from '@/services/System/BackgroundJobs/job.service';
import type { ImportBatch, TrackedJob } from '@/types/System/BackgroundJobs/job';
import type { ApiErrorResponse } from '@/types/api';
import type { AxiosError } from 'axios';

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
  }, 3000, { immediate: false });

  jobStore.$subscribe(() => {
    if (jobStore.activeJobs.some(j => j.status === 'processing')) resume();
    else pause();
  });

  return { jobStore };
};
