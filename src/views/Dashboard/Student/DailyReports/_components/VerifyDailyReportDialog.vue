<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDateLong } from '@/lib/date';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useMasterSignatureQuery } from '@/hooks/Authentication/settings.queries';
import { useAuthStore } from '@/stores/auth';
import { useBulkVerifyStudentDailyReportsMutation, useVerifyStudentDailyReportMutation } from '@/hooks/Student/DailyReports/dailyReport.mutations';
import { Loader2, CheckCheck, TriangleAlert, X } from '@lucide/vue';
import { VERIFY_DAILY_REPORT_STATUS_OPTIONS } from '@/types/Student/DailyReports/dailyReport';
import type { BulkResult } from '@/types/api';
import type { DailyReport, DailyReportStatus } from '@/types/Student/DailyReports/dailyReport';

const { t } = useI18n();

const props = withDefaults(defineProps<{
  open: boolean;
  report: DailyReport | null;
  bulkIds?: number[];
}>(), { bulkIds: () => [] });

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'verified', result: BulkResult | null): void;
}>();

const isBulk = computed(() => props.bulkIds.length > 0);

const isFeedbackRequired = computed(() =>
  values.report_status === 'Revision' || values.report_status === 'Rejected',
);

const schema = computed(() => z.object({
  report_status: z.enum(['Approved', 'Revision', 'Rejected'], {
    required_error: t('studentJournal.dailyReports.verifyDialog.validation.decisionRequired'),
    invalid_type_error: t('studentJournal.dailyReports.verifyDialog.validation.decisionRequired'),
  }),
  feedback: z.string().max(2000, t('studentJournal.dailyReports.verifyDialog.validation.feedbackMax')),
}).superRefine((val, ctx) => {
  if ((val.report_status === 'Revision' || val.report_status === 'Rejected') && val.feedback.trim() === '') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['feedback'],
      message: t('studentJournal.dailyReports.verifyDialog.validation.feedbackRequired'),
    });
  }
}));

interface VerifyFormValues {
  report_status: DailyReportStatus | undefined;
  feedback: string;
}

const { handleSubmit, setFieldValue, resetForm, values } = useForm<VerifyFormValues>({
  validationSchema: schema,
  initialValues: { report_status: undefined, feedback: '' },
});

const { mutate: verifyReport, isPending: isVerifying } = useVerifyStudentDailyReportMutation();
const { mutate: bulkVerify, isPending: isBulkVerifying } = useBulkVerifyStudentDailyReportsMutation();
const isPending = computed(() => isVerifying.value || isBulkVerifying.value);

/**
 * Tanda tangan master dibaca lewat `auth:read`. Tanpa izin itu, persetujuan tetap dikirim
 * dan backend yang menolak bila tanda tangan belum ada.
 */
const canReadSignature = useAuthStore().hasPermission('auth:read');
const { data: signatureUrl } = canReadSignature ? useMasterSignatureQuery() : { data: ref(undefined) };
const missingSignature = computed(() => canReadSignature && values.report_status === 'Approved' && !signatureUrl.value);

watch(() => props.open, (isOpen) => {
  if (isOpen) resetForm({ values: { report_status: undefined, feedback: props.report?.feedback ?? '' } });
});

const onSubmit = handleSubmit((formValues) => {
  if (!formValues.report_status) return;

  if (isBulk.value) {
    const feedback = formValues.feedback.trim() || null;
    if (props.bulkIds.length === 1) {
      verifyReport(
        { id: props.bulkIds[0], payload: { report_status: formValues.report_status, feedback } },
        { onSuccess: () => { emit('update:open', false); emit('verified', null); } }
      );
      return;
    }
    bulkVerify(
      { daily_report_ids: props.bulkIds, report_status: formValues.report_status, feedback },
      { onSuccess: (res) => { emit('update:open', false); emit('verified', res.data); } }
    );
    return;
  }

  if (!props.report) return;

  verifyReport(
    { id: props.report.id, payload: { report_status: formValues.report_status, feedback: formValues.feedback.trim() || null } },
    { onSuccess: () => emit('update:open', false) }
  );
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('studentJournal.dailyReports.verifyDialog.title') }}</DialogTitle>
        <DialogDescription v-if="isBulk">
          {{ t('studentJournal.dailyReports.verifyDialog.bulkDescription', { count: bulkIds.length }) }}
        </DialogDescription>
        <DialogDescription v-else>
          {{ report?.student_name || t('studentJournal.dailyReports.verifyDialog.studentFallback') }} &middot; {{ report ? formatDateLong(report.report_date) : '-' }}
        </DialogDescription>
      </DialogHeader>

      <form id="verify-daily-report-form" class="space-y-4" @submit.prevent="onSubmit">
        <FormField name="report_status">
          <FormItem>
            <FormLabel>{{ t('studentJournal.dailyReports.verifyDialog.decision') }}</FormLabel>
            <RadioGroup
              :model-value="values.report_status"
              class="grid grid-cols-1 gap-2"
              @update:model-value="(val) => setFieldValue('report_status', String(val) as DailyReportStatus)"
            >
              <label
                v-for="option in VERIFY_DAILY_REPORT_STATUS_OPTIONS"
                :key="option.value"
                class="flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors"
                :class="values.report_status === option.value ? 'border-teal-internity bg-teal-50' : 'border-slate-200 bg-white hover:bg-slate-50'"
              >
                <RadioGroupItem :value="option.value" class="mt-1" />
                <div>
                  <p class="text-sm font-bold text-navy-internity">{{ t(`studentJournal.dailyReports.verifyDialog.options.${option.value}.label`) }}</p>
                  <p class="text-xs text-slate-500">{{ t(`studentJournal.dailyReports.verifyDialog.options.${option.value}.description`) }}</p>
                </div>
              </label>
            </RadioGroup>
            <FormMessage />
          </FormItem>
        </FormField>

        <div v-if="missingSignature" class="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <TriangleAlert class="w-4 h-4 mt-0.5 shrink-0" />
          <p>
            {{ t('studentJournal.dailyReports.verifyDialog.missingSignature') }}
            <RouterLink :to="{ name: 'settings' }" class="font-semibold underline">{{ t('studentJournal.dailyReports.verifyDialog.setSignature') }}</RouterLink>
          </p>
        </div>

        <FormField v-slot="{ componentField }" name="feedback">
          <FormItem>
            <FormLabel>
              {{ t('studentJournal.dailyReports.verifyDialog.feedbackLabel') }}
              <span v-if="isFeedbackRequired" class="text-red-500">*</span>
            </FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" :placeholder="t('studentJournal.dailyReports.verifyDialog.feedbackPlaceholder')" />
            </FormControl>
            <FormDescription>{{ t('studentJournal.dailyReports.verifyDialog.characters', { count: values.feedback?.length ?? 0, max: 2000 }) }}</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" form="verify-daily-report-form" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <CheckCheck v-else class="w-4 h-4" />
          {{ t('studentJournal.dailyReports.verifyDialog.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
