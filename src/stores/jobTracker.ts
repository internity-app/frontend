import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { TrackedJob } from '@/types/System/BackgroundJobs/job';

const AUTO_CLOSE_SUCCESS_MS = 5000;
const AUTO_CLOSE_FAILURE_MS = 10000;

const hasImportFailures = (job: TrackedJob): boolean => {
  const details = job.details as { failed_count?: number } | undefined;
  return (details?.failed_count ?? 0) > 0;
};

export const useJobTrackerStore = defineStore('jobTracker', () => {
  const activeJobs = ref<TrackedJob[]>([]);
  const closeTimers = new Map<string, ReturnType<typeof setTimeout>>();

  const timerKey = (id: number, type: 'export' | 'import') => `${type}-${id}`;

  const hasActiveJobs = computed(() => activeJobs.value.length > 0);

  const addJob = (id: number, type: 'export' | 'import', title: string) => {
    if (!activeJobs.value.find(j => j.id === id && j.type === type)) {
      activeJobs.value.push({
        id,
        type,
        status: 'processing',
        progress: 0,
        title,
      });
    }
  };

  const updateJobProgress = (id: number, type: 'export' | 'import', updates: Partial<TrackedJob>) => {
    const job = activeJobs.value.find(j => j.id === id && j.type === type);
    if (!job) return;

    Object.assign(job, updates);

    if (job.status !== 'processing' && !closeTimers.has(timerKey(id, type))) {
      const delay = job.status === 'failed' || hasImportFailures(job) ? AUTO_CLOSE_FAILURE_MS : AUTO_CLOSE_SUCCESS_MS;
      closeTimers.set(timerKey(id, type), setTimeout(() => removeJob(id, type), delay));
    }
  };

  const removeJob = (id: number, type: 'export' | 'import') => {
    const key = timerKey(id, type);
    const timer = closeTimers.get(key);
    if (timer) clearTimeout(timer);
    closeTimers.delete(key);

    const idx = activeJobs.value.findIndex(j => j.id === id && j.type === type);
    if (idx !== -1) {
      activeJobs.value.splice(idx, 1);
    }
  };

  const clearCompleted = () => {
    activeJobs.value = activeJobs.value.filter(j => j.status === 'processing');
  };

  return {
    activeJobs,
    hasActiveJobs,
    addJob,
    updateJobProgress,
    removeJob,
    clearCompleted,
  };
});
