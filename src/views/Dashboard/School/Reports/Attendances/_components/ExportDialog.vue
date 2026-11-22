<script setup lang="ts">
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useExportAttendanceReportMutation } from '@/hooks/School/Reports/Attendances/attendanceReport.mutations';
import { Loader2, Download, X } from '@lucide/vue';
import { ATTENDANCE_REPORT_EXPORT_FORMAT_OPTIONS, ATTENDANCE_REPORT_EXPORT_LAYOUTS } from '@/types/School/Reports/Attendances/attendanceReport';
import type { ReportExportFormat } from '@/types/api';
import type {
  AttendanceReportExportLayout,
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

const schema = computed(() => z.object({
  format: z.enum(['xlsx', 'pdf'], { required_error: t('schoolReports.reports.attendances.export.formatRequired') }),
  layout: z.enum(['daily', 'summary'])
}));

const { handleSubmit, resetForm, values } = useZodForm({
  schema,
  initialValues: { format: 'xlsx' as ReportExportFormat, layout: 'daily' as AttendanceReportExportLayout }
});

const { mutate: exportReport, isPending } = useExportAttendanceReportMutation();

watch(() => props.open, (isOpen) => {
  if (isOpen) resetForm({ values: { format: 'xlsx', layout: 'daily' } });
});

const onSubmit = handleSubmit((formValues) => {
  exportReport({ ...props.filters, format: formValues.format, layout: formValues.layout }, {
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
        <div class="space-y-2">
          <Label>{{ t('schoolReports.reports.attendances.export.fileFormat') }}</Label>
          <Select
            :model-value="values.format"
            @update:model-value="(val) => { values.format = val === 'pdf' ? 'pdf' : 'xlsx'; }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolReports.shared.chooseFormat')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="opt in ATTENDANCE_REPORT_EXPORT_FORMAT_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolReports.reports.attendances.export.layout') }}</Label>
          <Select
            :model-value="values.layout"
            @update:model-value="(val) => { values.layout = val === 'summary' ? 'summary' : 'daily'; }"
          >
            <SelectTrigger class="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="layout in ATTENDANCE_REPORT_EXPORT_LAYOUTS" :key="layout" :value="layout">
                {{ t(`schoolReports.reports.attendances.export.layouts.${layout}`) }}
              </SelectItem>
            </SelectContent>
          </Select>
          <p class="text-xs text-slate-500">{{ t('schoolReports.reports.attendances.export.layoutHint') }}</p>
        </div>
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
