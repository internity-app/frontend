<script setup lang="ts">
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertCircle, Download, Loader2, X } from '@lucide/vue';
import { useImportBatchDetailQuery } from '@/hooks/School/Imports/importBatch.queries';
import { useDownloadImportErrorsMutation } from '@/hooks/School/Imports/importBatch.mutations';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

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

const { mutate: downloadErrors, isPending: isDownloading } = useDownloadImportErrorsMutation();
const handleDownload = (format: 'csv' | 'xlsx') => {
  if (props.batchId) downloadErrors({ id: props.batchId, format });
};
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
                  <TableHead class="px-4 py-3 text-xs uppercase text-slate-600">{{ t('schoolAcademic.imports.errorLog.skippedReason') }}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="(log, idx) in skippedLogs" :key="idx" class="last:border-b-0 hover:bg-slate-50">
                  <TableCell class="px-4 py-3 font-mono font-medium text-slate-700">{{ log.row }}</TableCell>
                  <TableCell class="px-4 py-3 text-slate-600">{{ log.reason }}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap justify-end gap-2 mt-4">
        <Button v-if="errorLogs.length > 0" variant="gradientTeal" :disabled="isDownloading" @click="handleDownload('csv')">
          <Loader2 v-if="isDownloading" class="w-4 h-4 animate-spin" />
          <Download v-else class="w-4 h-4" />
          {{ t('schoolAcademic.imports.errorLog.downloadCsv') }}
        </Button>
        <Button v-if="errorLogs.length > 0" variant="gradientTeal" :disabled="isDownloading" @click="handleDownload('xlsx')">
          <Download class="w-4 h-4" />
          {{ t('schoolAcademic.imports.errorLog.downloadXlsx') }}
        </Button>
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
