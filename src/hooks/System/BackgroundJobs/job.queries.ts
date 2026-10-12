import { useIntervalFn } from '@vueuse/core';
import { useJobTrackerStore } from '@/stores/jobTracker';
import { JobTrackingService } from '@/services/System/BackgroundJobs/job.service';
import type { TrackedJob } from '@/types/System/BackgroundJobs/job';

export const useJobStatusPolling = () => {
  const jobStore = useJobTrackerStore();

  const pollJob = async (job: TrackedJob) => {
    try {
      const res = job.type === 'export'
        ? await JobTrackingService.getExportStatus(job.id)
        : await JobTrackingService.getImportStatus(job.id);
      const data = res.data;
      if (!data) return;
      jobStore.updateJobProgress(job.id, job.type, {
        progress: data.progress_percentage,
        status: data.status === 'pending' ? 'processing' : data.status,
        details: data
      });
    } catch {
      jobStore.updateJobProgress(job.id, job.type, { status: 'failed' });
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
