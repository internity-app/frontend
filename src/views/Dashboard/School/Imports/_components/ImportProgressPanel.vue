<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useIntervalFn } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { AlertCircle, Ban, CheckCircle2, Clock, Loader2, XCircle } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import ProgressBar from '@/components/ui/ProgressBar.vue';
import { useImportBatchDetailQuery, useImportProgressQuery } from '@/hooks/School/Imports/importBatch.queries';
import { useCancelImportBatchMutation } from '@/hooks/School/Imports/importBatch.mutations';
import { confirmThen } from '@/lib/confirm';
import { useRefreshImportedData } from '@/hooks/System/BackgroundJobs/job.queries';
import { useJobTrackerStore } from '@/stores/jobTracker';
import { useAuthStore } from '@/stores/auth';
import { isTransientRequestError } from '@/lib/http';
import type { ImportBatch, ImportBatchStatus } from '@/types/School/Imports/importBatch';

const POLL_INTERVAL_MS = 3000;

const props = defineProps<{
  batchId: number;
  title: string;
  /** Lacak lewat endpoint berizin `*:create` (Siswa, Penempatan), bukan endpoint berizin baca. */
  uploaderEndpoint?: boolean;
}>();

const emit = defineEmits<{
  (e: 'completed', batch: ImportBatch | null): void;
  (e: 'reset'): void;
  (e: 'close'): void;
}>();

const { t } = useI18n();
const jobStore = useJobTrackerStore();
const refreshImportedData = useRefreshImportedData();

const batchIdRef = computed(() => props.batchId);
const authStore = useAuthStore();
const canTrack = computed(() => authStore.hasPermission('students:read') || authStore.hasPermission('companies:read'));
const { data, isError, error, refetch } = props.uploaderEndpoint
  ? useImportProgressQuery(batchIdRef)
  : canTrack.value ? useImportBatchDetailQuery(batchIdRef) : { data: ref(undefined), isError: ref(false), error: ref(null), refetch: () => undefined };

const batch = computed(() => data.value?.data ?? null);
const status = computed<ImportBatchStatus>(() => batch.value?.status ?? 'pending');
const isFinished = computed(() => status.value === 'completed' || status.value === 'failed' || status.value === 'cancelled');
const { mutate: cancelImport, isPending: isCancelling } = useCancelImportBatchMutation();

const handleCancel = () => {
  confirmThen({
    title: t('schoolAcademic.imports.index.cancelConfirm.title'),
    message: t('schoolAcademic.imports.index.cancelConfirm.message'),
    variant: 'destructive',
  }, () => cancelImport(props.batchId));
};
const errorLogs = computed(() => batch.value?.error_logs ?? []);
const progress = computed(() => Math.min(100, Math.max(0, batch.value?.progress_percentage ?? 0)));

const statusLabels = computed<Record<ImportBatchStatus, string>>(() => ({
  pending: t('schoolAcademic.imports.progress.status.pending'),
  processing: t('schoolAcademic.imports.progress.status.processing'),
  completed: t('schoolAcademic.imports.progress.status.completed'),
  failed: t('schoolAcademic.imports.progress.status.failed'),
  cancelled: t('schoolAcademic.imports.progress.status.cancelled'),
}));

const { pause } = useIntervalFn(() => refetch(), POLL_INTERVAL_MS);

watch(isError, (failed) => {
  if (failed && !isTransientRequestError(error.value)) pause();
});

watch(isFinished, (finished) => {
  if (!finished) return;
  pause();
  if (batch.value) refreshImportedData(batch.value.type);
  emit('completed', batch.value);
});

/** Dialog ditutup saat proses masih berjalan: pelacakan dilanjutkan lewat kartu progres di pojok layar. */
onBeforeUnmount(() => {
  const hasPermanentError = isError.value && !isTransientRequestError(error.value);
  if (!isFinished.value && !hasPermanentError) jobStore.addJob(props.batchId, 'import', props.title);
});
</script>

<template>
  <div class="space-y-4">
    <div
      :class="[
        'flex items-center gap-3 rounded-lg border p-4',
        status === 'completed' ? 'border-emerald-200 bg-emerald-50' : '',
        status === 'failed' ? 'border-red-200 bg-red-50' : '',
        status === 'cancelled' || status === 'pending' || status === 'processing' ? 'border-slate-200 bg-slate-50' : '',
      ]"
    >
      <CheckCircle2 v-if="status === 'completed'" class="w-6 h-6 shrink-0 text-emerald-600" />
      <XCircle v-else-if="status === 'failed'" class="w-6 h-6 shrink-0 text-red-600" />
      <Ban v-else-if="status === 'cancelled'" class="w-6 h-6 shrink-0 text-slate-600" />
      <Loader2 v-else-if="status === 'processing'" class="w-6 h-6 shrink-0 animate-spin text-teal-internity" />
      <Clock v-else class="w-6 h-6 shrink-0 text-slate-500" />

      <div class="min-w-0">
        <p class="text-sm font-bold text-navy-internity">{{ statusLabels[status] }}</p>
        <p class="text-xs text-slate-500">
          <template v-if="batch && batch.total_rows > 0">{{ t('schoolAcademic.imports.progress.processedRows', { processed: batch.processed_rows, total: batch.total_rows }) }}</template>
          <template v-else>{{ t('schoolAcademic.imports.progress.preparing') }}</template>
        </p>
      </div>
    </div>

    <div>
      <div class="mb-1 flex justify-between text-xs text-slate-500">
        <span>{{ t('schoolAcademic.imports.progress.progress') }}</span>
        <span class="font-semibold text-navy-internity">{{ progress }}%</span>
      </div>
      <ProgressBar
        :value="progress"
        :tone="status === 'failed' ? 'danger' : 'teal'"
        :pulse="status === 'pending'"
        :indeterminate="status === 'pending' && progress === 0"
      />
    </div>

    <div class="grid grid-cols-3 gap-2 text-center">
      <div class="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-3">
        <p class="text-lg font-bold text-emerald-700 md:text-xl">{{ batch?.success_count ?? 0 }}</p>
        <p class="text-xs text-emerald-700">{{ t('schoolAcademic.imports.progress.success') }}</p>
      </div>
      <div class="rounded-lg border border-amber-200 bg-amber-50 px-2 py-3">
        <p class="text-lg font-bold text-amber-700 md:text-xl">{{ batch?.skipped_count ?? 0 }}</p>
        <p class="text-xs text-amber-700">{{ t('schoolAcademic.imports.progress.skipped') }}</p>
      </div>
      <div class="rounded-lg border border-red-200 bg-red-50 px-2 py-3">
        <p class="text-lg font-bold text-red-700 md:text-xl">{{ batch?.failed_count ?? 0 }}</p>
        <p class="text-xs text-red-700">{{ t('schoolAcademic.imports.progress.failed') }}</p>
      </div>
    </div>

    <div v-if="errorLogs.length > 0" class="overflow-hidden rounded-lg border border-red-200">
      <div class="flex items-center gap-2 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
        <AlertCircle class="w-4 h-4" />
        {{ t('schoolAcademic.imports.progress.errorDetails') }}
      </div>
      <ul class="max-h-48 divide-y divide-slate-100 overflow-y-auto bg-white text-xs">
        <li v-for="(log, index) in errorLogs" :key="index" class="flex gap-3 px-3 py-2">
          <span class="shrink-0 font-mono font-semibold text-slate-600">{{ t('schoolAcademic.imports.progress.rowLabel', { row: log.row }) }}</span>
          <span class="wrap-break-word text-red-600">{{ log.error }}</span>
        </li>
      </ul>
    </div>

    <p v-if="!isFinished" class="text-xs text-slate-500">
      {{ t('schoolAcademic.imports.progress.canClose') }}
    </p>

    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button
        v-if="!isFinished && canTrack"
        type="button"
        variant="destructive"
        :disabled="isCancelling"
        @click="handleCancel"
      >
        <Loader2 v-if="isCancelling" class="w-4 h-4 animate-spin" />
        <Ban v-else class="w-4 h-4" />
        {{ t('schoolAcademic.imports.index.cancel') }}
      </Button>
      <Button v-if="isFinished" type="button" variant="gradientNavy" @click="emit('reset')">{{ t('schoolAcademic.imports.progress.importAgain') }}</Button>
      <Button type="button" variant="navy" @click="emit('close')">{{ isFinished ? t('schoolAcademic.imports.progress.done') : t('ui.dialog.close') }}</Button>
    </div>
  </div>
</template>
