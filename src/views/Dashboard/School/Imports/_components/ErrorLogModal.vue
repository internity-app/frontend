<script setup lang="ts">
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertCircle, X } from 'lucide-vue-next';
import { useImportBatchDetailQuery } from '@/hooks/School/Imports/importBatch.queries';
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
      
      <div v-else class="text-center py-8 text-slate-500">
        {{ t('schoolAcademic.imports.errorLog.empty') }}
      </div>

      <div class="flex justify-end gap-2 mt-4">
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
