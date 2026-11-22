<script setup lang="ts">
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertCircle, ChevronDown, Download, Loader2, X } from '@lucide/vue';
import { useImportBatchDetailQuery } from '@/hooks/School/Imports/importBatch.queries';
import { useDownloadImportReportMutation } from '@/hooks/School/Imports/importBatch.mutations';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { DownloadImportReportParams, ImportRowData } from '@/types/School/Imports/importBatch';

const textOf = (value: string | number | null | undefined) => (value === null || value === undefined ? '' : String(value).trim());

const summarizeImportRow = (data?: ImportRowData) => {
  if (!data) return { name: '', identity: '' };
  return {
    name: textOf(data.full_name) || textOf(data.name),
    identity: textOf(data.email) || textOf(data.nisn) || textOf(data.employee_number),
  };
};

const { t } = useI18n();
const props = defineProps<{
  open: boolean;
  batchId: number | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { data, isLoading } = useImportBatchDetailQuery(computed(() => props.batchId));

const errorLogs = computed(() => {
  return data.value?.data?.error_logs || [];
});

const skippedLogs = computed(() => data.value?.data?.skipped_logs || []);

const { mutate: downloadReport, isPending: isDownloading } = useDownloadImportReportMutation();
const handleDownload = (params: DownloadImportReportParams) => {
  if (props.batchId) downloadReport({ id: props.batchId, ...params });
};

const reportOptions = computed(() => {
  const hasErrors = errorLogs.value.length > 0;
  const hasSkipped = skippedLogs.value.length > 0;
  const options: { key: string; label: string; params: DownloadImportReportParams }[] = [];
  if (hasErrors) {
    options.push({ key: 'failed', label: t('schoolAcademic.imports.errorLog.download.failed'), params: { format: 'csv', type: 'failed' } });
    options.push({ key: 'reasons', label: t('schoolAcademic.imports.errorLog.download.reasons'), params: { format: 'csv', type: 'reasons' } });
  }
  if (hasSkipped) {
    options.push({ key: 'skipped', label: t('schoolAcademic.imports.errorLog.download.skipped'), params: { format: 'csv', type: 'skipped' } });
  }
  if (hasErrors || hasSkipped) {
    options.push({ key: 'full', label: t('schoolAcademic.imports.errorLog.download.full'), params: { format: 'xlsx' } });
  }
  return options;
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2 text-red-600">
          <AlertCircle class="w-5 h-5" />
          {{ t('schoolAcademic.imports.errorLog.title') }}
        </DialogTitle>
        <DialogDescription>
          {{ t('schoolAcademic.imports.errorLog.description') }}
        </DialogDescription>
      </DialogHeader>

      <div v-if="isLoading" class="flex justify-center p-12">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-internity"></div>
      </div>
      
      <div v-else-if="errorLogs.length > 0" class="mt-4 border rounded-md overflow-hidden bg-white">
        <div class="max-h-96 overflow-y-auto">
          <Table>
            <TableHeader class="bg-slate-100">
              <TableRow>
                <TableHead class="px-4 py-3 text-xs uppercase text-slate-600">{{ t('schoolAcademic.imports.errorLog.rowNumber') }}</TableHead>
                <TableHead class="px-4 py-3 text-xs uppercase text-slate-600">{{ t('schoolAcademic.imports.errorLog.data') }}</TableHead>
                <TableHead class="px-4 py-3 text-xs uppercase text-slate-600">{{ t('schoolAcademic.imports.errorLog.message') }}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow
                v-for="(log, idx) in errorLogs"
                :key="idx"
                class="last:border-b-0 hover:bg-slate-50"
              >
                <TableCell class="px-4 py-3 font-mono font-medium text-slate-700">
                  {{ log.row }}
                </TableCell>
                <TableCell class="px-4 py-3">
                  <template v-if="summarizeImportRow(log.data).name || summarizeImportRow(log.data).identity">
                    <p class="font-semibold text-navy-internity">{{ summarizeImportRow(log.data).name || '-' }}</p>
                    <p class="text-xs text-slate-500">{{ summarizeImportRow(log.data).identity || '-' }}</p>
                  </template>
                  <span v-else class="text-slate-400">-</span>
                </TableCell>
                <TableCell class="px-4 py-3">
                  <p class="text-red-600">{{ log.error }}</p>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </div>
      
      <div v-else-if="skippedLogs.length === 0" class="text-center py-8 text-slate-500">
        {{ t('schoolAcademic.imports.errorLog.empty') }}
      </div>

      <div v-if="!isLoading && skippedLogs.length > 0" class="mt-4 space-y-2">
        <h3 class="text-sm font-semibold text-navy-internity">{{ t('schoolAcademic.imports.errorLog.skippedTitle', { count: skippedLogs.length }) }}</h3>
        <div class="border rounded-md overflow-hidden bg-white">
          <div class="max-h-60 overflow-y-auto">
            <Table>
              <TableHeader class="bg-slate-100">
                <TableRow>
                  <TableHead class="px-4 py-3 text-xs uppercase text-slate-600">{{ t('schoolAcademic.imports.errorLog.rowNumber') }}</TableHead>
                  <TableHead class="px-4 py-3 text-xs uppercase text-slate-600">{{ t('schoolAcademic.imports.errorLog.data') }}</TableHead>
                  <TableHead class="px-4 py-3 text-xs uppercase text-slate-600">{{ t('schoolAcademic.imports.errorLog.skippedReason') }}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="(log, idx) in skippedLogs" :key="idx" class="last:border-b-0 hover:bg-slate-50">
                  <TableCell class="px-4 py-3 font-mono font-medium text-slate-700">{{ log.row }}</TableCell>
                  <TableCell class="px-4 py-3">
                    <template v-if="summarizeImportRow(log.data).name || summarizeImportRow(log.data).identity">
                      <p class="font-semibold text-navy-internity">{{ summarizeImportRow(log.data).name || '-' }}</p>
                      <p class="text-xs text-slate-500">{{ summarizeImportRow(log.data).identity || '-' }}</p>
                    </template>
                    <span v-else class="text-slate-400">-</span>
                  </TableCell>
                  <TableCell class="px-4 py-3 text-slate-600">{{ log.reason }}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      <p v-if="!isLoading && errorLogs.length > 0" class="mt-4 text-xs text-slate-500">
        {{ t('schoolAcademic.imports.errorLog.fixHint') }}
      </p>

      <div class="flex flex-wrap justify-end gap-2 mt-4">
        <DropdownMenu v-if="reportOptions.length > 0" :modal="false">
          <DropdownMenuTrigger as-child>
            <Button variant="gradientTeal" :disabled="isDownloading">
              <Loader2 v-if="isDownloading" class="w-4 h-4 animate-spin" />
              <Download v-else class="w-4 h-4" />
              {{ t('schoolAcademic.imports.errorLog.download.label') }}
              <ChevronDown class="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="z-60 w-72 rounded-xl p-1.5">
            <DropdownMenuItem
              v-for="option in reportOptions"
              :key="option.key"
              class="cursor-pointer rounded-lg text-slate-600 focus:bg-slate-100 focus:text-navy-internity"
              @click="handleDownload(option.params)"
            >
              {{ option.label }}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <DialogClose as-child>
          <Button variant="outline">
            <X class="w-4 h-4" />
            {{ t('ui.dialog.close') }}
          </Button>
        </DialogClose>
      </div>
    </DialogContent>
  </Dialog>
</template>
