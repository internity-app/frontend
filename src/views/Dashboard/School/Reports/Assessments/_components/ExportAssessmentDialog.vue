<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useExportAssessmentReportMutation } from '@/hooks/School/Reports/Assessments/assessmentReport.mutations';
import { ASSESSMENT_EXPORT_FORMAT_OPTIONS } from '@/types/School/Reports/Assessments/assessmentReport';
import type { AssessmentExportParams, AssessmentExportFormat } from '@/types/School/Reports/Assessments/assessmentReport';
import { Download, Loader2, X } from 'lucide-vue-next';

const props = defineProps<{
  open: boolean;
  filters: AssessmentExportParams;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const schema = computed(() => toTypedSchema(
  z.object({
    format: z.enum(['excel', 'pdf'], {
      required_error: t('schoolReports.reports.assessments.export.formatRequired'),
      invalid_type_error: t('schoolReports.reports.assessments.export.formatInvalid'),
    }),
  }),
));

const { handleSubmit, resetForm } = useForm({
  validationSchema: schema,
  initialValues: { format: 'excel' as AssessmentExportFormat },
});

const { mutate: exportReport, isPending } = useExportAssessmentReportMutation();

const onSubmit = handleSubmit((values) => {
  exportReport(
    { ...props.filters, format: values.format },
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
        <FormField v-slot="{ componentField }" name="format">
          <FormItem>
            <FormLabel>{{ t('schoolReports.reports.assessments.export.fileFormat') }}</FormLabel>
            <Select v-bind="componentField">
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue :placeholder="t('schoolReports.shared.chooseFormat')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in ASSESSMENT_EXPORT_FORMAT_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="flex justify-end gap-2 pt-2">
          <DialogClose as-child>
            <Button type="button" variant="outline" :disabled="isPending">
              <X class="w-4 h-4" />
              {{ t('schoolReports.shared.cancel') }}
            </Button>
          </DialogClose>
          <Button type="submit" variant="gradientTeal" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
            <Download v-else class="w-4 h-4 " />
            {{ t('schoolReports.shared.export') }}
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</template>
