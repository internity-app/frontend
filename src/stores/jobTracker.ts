import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { TrackedJob } from '@/types/System/BackgroundJobs/job';

export const useJobTrackerStore = defineStore('jobTracker', () => {
  const activeJobs = ref<TrackedJob[]>([]);

  const hasActiveJobs = computed(() => activeJobs.value.length > 0);

  const addJob = (id: number, type: 'export' | 'import', title: string) => {
    // Prevent duplicates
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
    if (job) {
      Object.assign(job, updates);
    }
  };

  const removeJob = (id: number, type: 'export' | 'import') => {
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
