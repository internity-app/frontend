<script setup lang="ts">
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useExportAttendanceReportMutation } from '@/hooks/School/Reports/Attendances/attendanceReport.mutations';
import { Loader2, Download, X } from 'lucide-vue-next';
import { ATTENDANCE_REPORT_EXPORT_FORMAT_OPTIONS } from '@/types/School/Reports/Attendances/attendanceReport';
import type {
  AttendanceReportExportFormat,
  AttendanceReportExportParams,
} from '@/types/School/Reports/Attendances/attendanceReport';

const props = defineProps<{
  open: boolean;
  filters: AttendanceReportExportParams;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const schema = computed(() => toTypedSchema(z.object({
  format: z.enum(['excel', 'pdf'], { required_error: t('schoolReports.reports.attendances.export.formatRequired') })
})));

const { handleSubmit, setFieldValue, resetForm } = useForm({
  validationSchema: schema,
  initialValues: { format: 'excel' as AttendanceReportExportFormat }
});

const { mutate: exportReport, isPending } = useExportAttendanceReportMutation();

watch(() => props.open, (isOpen) => {
  if (isOpen) resetForm({ values: { format: 'excel' } });
});

const onSubmit = handleSubmit((values) => {
  exportReport({ ...props.filters, format: values.format }, {
    onSuccess: () => emit('update:open', false)
  });
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('schoolReports.reports.attendances.export.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('schoolReports.reports.attendances.export.description') }}
        </DialogDescription>
      </DialogHeader>

      <form id="export-attendance-report-form" class="space-y-4" @submit.prevent="onSubmit">
        <FormField v-slot="{ componentField }" name="format">
          <FormItem>
            <FormLabel>{{ t('schoolReports.reports.attendances.export.fileFormat') }}</FormLabel>
            <Select
              :model-value="componentField.modelValue"
              @update:model-value="(val) => setFieldValue('format', val === 'pdf' ? 'pdf' : 'excel')"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue :placeholder="t('schoolReports.shared.chooseFormat')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in ATTENDANCE_REPORT_EXPORT_FORMAT_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('schoolReports.shared.cancel') }}
        </Button>
        <Button type="submit" form="export-attendance-report-form" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Download v-else class="w-4 h-4" />
          {{ t('schoolReports.shared.export') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
