<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useJobStatusPolling } from '@/hooks/System/BackgroundJobs/job.queries';
import { FileUp, FileDown, CheckCircle, XCircle, Loader2, X, Download, TriangleAlert } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import ProgressBar from '@/components/shared/ProgressBar.vue';
import { JobTrackingService } from '@/services/System/BackgroundJobs/job.service';
import { saveDownloadedFile } from '@/lib/file';
import { toast } from '@/lib/toast';
import ErrorLogModal from '@/views/Dashboard/School/Imports/_components/ErrorLogModal.vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { ExportBatch, ImportBatch, TrackedJob } from '@/types/System/BackgroundJobs/job';

const { t } = useI18n();
const { jobStore } = useJobStatusPolling();

const errorLogBatchId = ref<number | null>(null);
const isErrorLogOpen = ref(false);

const asImport = (job: TrackedJob): ImportBatch | null =>
  job.type === 'import' && job.details ? (job.details as ImportBatch) : null;

const asExport = (job: TrackedJob): ExportBatch | null =>
  job.type === 'export' && job.details ? (job.details as ExportBatch) : null;

const successCount = (job: TrackedJob): number => asImport(job)?.success_count ?? 0;
const failedCount = (job: TrackedJob): number => asImport(job)?.failed_count ?? 0;

const failureReason = (job: TrackedJob): string | null => {
  const firstLog = asImport(job)?.error_logs?.[0];
  if (firstLog && typeof firstLog.error === 'string') return firstLog.error;
  return asExport(job)?.error_message ?? job.errorMessage ?? null;
};

const canShowErrorLog = (job: TrackedJob): boolean =>
  job.type === 'import' && (failedCount(job) > 0 || (asImport(job)?.error_logs?.length ?? 0) > 0);

const openErrorLog = (job: TrackedJob) => {
  errorLogBatchId.value = job.id;
  isErrorLogOpen.value = true;
};

const autoDownloadedIds = new Set<number>();

const handleDownload = async (id: number) => {
  try {
    saveDownloadedFile(await JobTrackingService.downloadExport(id));
  } catch (error) {
    toast.error((error as AxiosError<ApiErrorResponse>).response?.data?.message as string);
  }
};

watch(
  () => jobStore.activeJobs,
  (jobs) => {
    for (const job of jobs) {
      if (job.type === 'export' && job.status === 'completed' && !autoDownloadedIds.has(job.id)) {
        autoDownloadedIds.add(job.id);
        void handleDownload(job.id);
      }
    }
  },
  { deep: true, immediate: true }
);
</script>

<template>
  <Teleport to="body">
    <div v-if="jobStore.activeJobs.length > 0" class="fixed bottom-4 right-4 z-toast flex w-80 max-w-full flex-col gap-3 px-4 sm:w-96 sm:px-0 md:w-112">
    <div
      v-for="job in jobStore.activeJobs"
      :key="`${job.type}-${job.id}`"
      class="relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl animate-in slide-in-from-bottom-5"
    >
      <div class="p-4 md:p-5">
        <div class="mb-2 flex items-start justify-between gap-2 md:mb-3">
          <div class="flex min-w-0 items-center gap-2">
            <FileDown v-if="job.type === 'export'" class="w-4 h-4 shrink-0 text-navy-internity md:w-5 md:h-5" />
            <FileUp v-else class="w-4 h-4 shrink-0 text-navy-internity md:w-5 md:h-5" />
            <h4 class="line-clamp-1 text-sm font-bold text-slate-800 md:text-base" :title="job.title">{{ job.title }}</h4>
          </div>
          <Button type="button" variant="ghost" size="icon-xs" class="shrink-0" @click="jobStore.removeJob(job.id, job.type)">
            <X class="size-4 md:size-5" />
          </Button>
        </div>

        <div v-if="job.status === 'processing'">
          <div class="mb-1 flex justify-between text-xs text-slate-500 md:text-sm">
            <span class="flex items-center gap-1"><Loader2 class="w-3 h-3 animate-spin md:w-4 md:h-4" /> {{ t('layout.jobs.processing') }}</span>
            <span>{{ job.progress }}%</span>
          </div>
          <ProgressBar :value="job.progress" size="sm" />
        </div>

        <div v-else-if="job.status === 'completed'" class="mt-3 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 md:text-sm">
              <CheckCircle class="w-4 h-4 md:w-5 md:h-5" />
              {{ t('layout.jobs.done') }}
            </div>
            <Button
              v-if="job.type === 'export' && (job.details as { download_stream_url?: string })?.download_stream_url"
              size="sm"
              variant="gradientTeal"
              @click="handleDownload(job.id)"
            >
              <Download class="w-3 h-3 mr-1 md:w-4 md:h-4" /> {{ t('layout.jobs.download') }}
            </Button>
            <span v-else-if="job.type === 'import'" class="text-xs text-slate-500 md:text-sm">
              {{ t('layout.jobs.successCount', { count: successCount(job) }) }}<template v-if="failedCount(job) > 0"> · {{ t('layout.jobs.failedCount', { count: failedCount(job) }) }}</template>
            </span>
          </div>

          <div v-if="failedCount(job) > 0" class="flex items-start justify-between gap-2 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800 md:text-sm">
            <span class="flex items-start gap-1.5">
              <TriangleAlert class="mt-0.5 w-4 h-4 shrink-0" />
              <span>{{ failureReason(job) ?? t('layout.jobs.partialFailure') }}</span>
            </span>
            <Button type="button" variant="link" size="xs" class="shrink-0" @click="openErrorLog(job)">{{ t('layout.jobs.viewDetail') }}</Button>
          </div>
        </div>

        <div v-else-if="job.status === 'failed'" class="mt-2 space-y-2">
          <div class="flex items-center gap-1.5 text-xs font-semibold text-red-600 md:text-sm">
            <XCircle class="w-4 h-4 md:w-5 md:h-5" />
            {{ t('layout.jobs.failed') }}
          </div>
          <div v-if="failureReason(job) || canShowErrorLog(job)" class="flex items-start justify-between gap-2 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700 md:text-sm">
            <span class="wrap-break-word">{{ failureReason(job) }}</span>
            <Button v-if="canShowErrorLog(job)" type="button" variant="link" size="xs" class="shrink-0" @click="openErrorLog(job)">{{ t('layout.jobs.viewDetail') }}</Button>
          </div>
        </div>
      </div>
    </div>
  </div>
  </Teleport>

  <ErrorLogModal v-model:open="isErrorLogOpen" :batch-id="errorLogBatchId" />
</template>
