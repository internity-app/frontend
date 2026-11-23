<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useExportAssessmentReportMutation } from '@/hooks/School/Reports/Assessments/assessmentReport.mutations';
import { ASSESSMENT_EXPORT_FORMAT_OPTIONS } from '@/types/School/Reports/Assessments/assessmentReport';
import type { ReportExportFormat } from '@/types/api';
import type { AssessmentExportParams } from '@/types/School/Reports/Assessments/assessmentReport';
import { Download, Loader2, X } from '@lucide/vue';

const props = defineProps<{
  open: boolean;
  filters: AssessmentExportParams;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const schema = computed(() =>
  z.object({
    format: z.enum(['xlsx', 'pdf'], {
      error: (issue) => (issue.input === undefined
        ? t('schoolReports.reports.assessments.export.formatRequired')
        : t('schoolReports.reports.assessments.export.formatInvalid')),
    }),
  }),
);

const { handleSubmit, resetForm, values } = useZodForm({
  schema,
  initialValues: { format: 'xlsx' as ReportExportFormat },
});

const { mutate: exportReport, isPending } = useExportAssessmentReportMutation();

const onSubmit = handleSubmit((formValues) => {
  exportReport(
    { ...props.filters, format: formValues.format },
    {
      onSuccess: () => {
        resetForm();
        emit('update:open', false);
      },
    },
  );
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <Download class="w-5 h-5 text-teal-600" />
          {{ t('schoolReports.reports.assessments.export.title') }}
        </DialogTitle>
        <DialogDescription>
          {{ t('schoolReports.reports.assessments.export.description') }}
        </DialogDescription>
      </DialogHeader>

      <form class="space-y-4 py-4" @submit.prevent="onSubmit">
        <div class="space-y-2">
          <Label>{{ t('schoolReports.reports.assessments.export.fileFormat') }}</Label>
          <Select :model-value="values.format" @update:model-value="(val) => { values.format = val === 'pdf' ? 'pdf' : 'xlsx'; }">
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolReports.shared.chooseFormat')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="opt in ASSESSMENT_EXPORT_FORMAT_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <DialogClose as-child>
            <Button type="button" variant="outline" :disabled="isPending">
              <X class="w-4 h-4" />
              {{ t('schoolReports.shared.cancel') }}
            </Button>
          </DialogClose>
          <Button type="submit" variant="navy" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
            <Download v-else class="w-4 h-4 " />
            {{ t('schoolReports.shared.export') }}
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</template>
