<script setup lang="ts">
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useExportDailyReportsMutation } from '@/hooks/School/Reports/DailyReports/dailyReport.mutations';
import { DAILY_REPORT_EXPORT_FORMAT_OPTIONS } from '@/types/School/Reports/DailyReports/dailyReport';
import type { DailyReportFilters, DailyReportExportFormat } from '@/types/School/Reports/DailyReports/dailyReport';
import { Download, Loader2 } from 'lucide-vue-next';

const props = defineProps<{
  open: boolean;
  filters: DailyReportFilters;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

interface ExportFormValues {
  format: DailyReportExportFormat;
}

const schema = toTypedSchema(
  z.object({
    format: z.enum(['excel', 'pdf'], { message: 'Format ekspor wajib dipilih' }),
  })
);

const form = useForm<ExportFormValues>({
  validationSchema: schema,
  initialValues: { format: 'excel' },
});

const { mutate: exportReports, isPending } = useExportDailyReportsMutation();

const onSubmit = form.handleSubmit((values) => {
  // Gunakan filter aktif; abaikan paginasi
  const { page: _page, per_page: _perPage, ...currentFilters } = props.filters;
  exportReports(
    { ...currentFilters, format: values.format },
    { onSuccess: () => emit('update:open', false) }
  );
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <Download class="w-5 h-5 text-teal-600" />
          Ekspor Rekap Jurnal Harian
        </DialogTitle>
        <DialogDescription>
          Data yang diekspor mengikuti filter yang sedang aktif. Proses berjalan di latar belakang dan file dapat diunduh setelah selesai.
        </DialogDescription>
      </DialogHeader>

      <form id="export-daily-report-form" class="space-y-4 py-4" @submit.prevent="onSubmit">
        <FormField v-slot="{ componentField }" name="format">
          <FormItem>
            <FormLabel>Format File</FormLabel>
            <Select v-bind="componentField">
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue placeholder="Pilih format" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in DAILY_REPORT_EXPORT_FORMAT_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>
      </form>

      <DialogFooter class="gap-2">
        <DialogClose as-child>
          <Button variant="outline" type="button" :disabled="isPending">Batal</Button>
        </DialogClose>
        <Button variant="navy" type="submit" form="export-daily-report-form" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Download v-else class="w-4 h-4 " />
          Ekspor
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
