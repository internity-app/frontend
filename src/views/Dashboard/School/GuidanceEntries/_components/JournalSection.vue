<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { formatDateTimeShort } from '@/lib/date';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DetailCallout, DetailSection } from '@/components/ui/detail';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import {
  useExportSchoolGuidancePdfMutation,
  useSignSchoolGuidanceJournalMutation,
  useUpdateSchoolGuidanceReportTitleMutation,
} from '@/hooks/School/GuidanceEntries/guidanceEntry.mutations';
import { BookCheck, Download, Loader2, Save, Stamp } from '@lucide/vue';
import { GUIDANCE_REPORT_TITLE_MAX_LENGTH } from '@/types/Student/GuidanceEntries/guidanceEntry';
import type { GuidanceJournalStatus } from '@/types/Student/GuidanceEntries/guidanceEntry';

const props = defineProps<{
  placementId: number;
  reportTitle: string | null;
  status: GuidanceJournalStatus | null;
}>();

const { t } = useI18n();
const authStore = useAuthStore();

const canApprove = computed(() => authStore.hasPermission('guidance-journals:approve'));
const canRead = computed(() => authStore.hasPermission('guidance-journals:read'));
const canEditTitle = computed(() => canApprove.value
  || authStore.hasPermission('guidance-journals:update')
  || authStore.hasPermission('guidance-journals:create'));

const journal = ref<GuidanceJournalStatus | null>(props.status);
watch(() => props.status, (status) => { journal.value = status; });

const isSigned = computed(() => !!journal.value?.is_signed);
const hasActions = computed(() => canRead.value || (canApprove.value && !isSigned.value));

const schema = computed(() => z.object({
  report_title: z
    .string({ required_error: t('guidanceJournal.reportTitle.validation.required') })
    .trim()
    .min(1, t('guidanceJournal.reportTitle.validation.required'))
    .max(GUIDANCE_REPORT_TITLE_MAX_LENGTH, t('guidanceJournal.reportTitle.validation.max', { max: GUIDANCE_REPORT_TITLE_MAX_LENGTH })),
}));

const { handleSubmit, resetForm } = useForm<{ report_title: string }>({
  validationSchema: schema,
  initialValues: { report_title: props.reportTitle ?? '' },
});

const { mutate: updateTitle, isPending: isSavingTitle } = useUpdateSchoolGuidanceReportTitleMutation();
const { mutate: signJournal, isPending: isSigning } = useSignSchoolGuidanceJournalMutation();
const { mutate: exportPdf, isPending: isExporting } = useExportSchoolGuidancePdfMutation();

const onSaveTitle = handleSubmit((values) => {
  updateTitle(
    { placementId: props.placementId, payload: { report_title: values.report_title.trim() } },
    {
      onSuccess: (res) => {
        journal.value = res.data;
        resetForm({ values: { report_title: res.data.report_title ?? values.report_title.trim() } });
      },
    },
  );
});

const handleSignJournal = () => {
  confirmThen({
    title: t('guidanceJournal.journal.signConfirmTitle'),
    message: t('guidanceJournal.journal.signConfirmMessage'),
    variant: 'navy',
  }, () => signJournal(props.placementId, { onSuccess: (res) => { journal.value = res.data; } }));
};
</script>

<template>
  <DetailSection :title="t('guidanceJournal.journal.title')" :description="t('guidanceJournal.journal.subtitle')" :icon="BookCheck">
    <div class="space-y-5">
      <form v-if="canEditTitle && !isSigned" class="flex flex-col gap-3 md:flex-row md:items-start" @submit.prevent="onSaveTitle">
        <FormField v-slot="{ componentField }" name="report_title">
          <FormItem class="flex-1">
            <FormLabel>{{ t('guidanceJournal.reportTitle.label') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" :placeholder="t('guidanceJournal.reportTitle.placeholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        <Button type="submit" variant="navy" class="md:mt-6" :disabled="isSavingTitle">
          <Loader2 v-if="isSavingTitle" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          {{ t('guidanceJournal.journal.saveTitle') }}
        </Button>
      </form>

      <div v-else-if="reportTitle" class="space-y-1 rounded-md border border-slate-200 bg-slate-50 p-3">
        <p class="text-xs font-medium text-slate-500">{{ t('guidanceJournal.reportTitle.label') }}</p>
        <p class="text-sm font-semibold text-navy-internity">{{ reportTitle }}</p>
      </div>

      <DetailCallout :variant="isSigned ? 'success' : 'warning'" :title="t('guidanceJournal.journal.statusLabel')">
        <template v-if="isSigned">
          {{ t('guidanceJournal.journal.approvedBy', { name: journal?.signer?.full_name || '-', date: formatDateTimeShort(journal?.signed_at) }) }}
        </template>
        <template v-else>
          <p>{{ t('guidanceJournal.journal.notApproved') }}</p>
          <p class="mt-1">{{ t('guidanceJournal.journal.pdfNote') }}</p>
        </template>
      </DetailCallout>
    </div>

    <template v-if="hasActions" #footer>
      <div class="flex flex-col gap-2 md:flex-row md:justify-end">
        <Button v-if="canRead" type="button" variant="gradientTeal" :disabled="isExporting" @click="exportPdf(placementId)">
          <Loader2 v-if="isExporting" class="w-4 h-4 animate-spin" />
          <Download v-else class="w-4 h-4" />
          {{ t('guidanceJournal.journal.downloadPdf') }}
        </Button>
        <Button v-if="canApprove && !isSigned" type="button" variant="navy" :disabled="isSigning" @click="handleSignJournal">
          <Loader2 v-if="isSigning" class="w-4 h-4 animate-spin" />
          <Stamp v-else class="w-4 h-4" />
          {{ t('guidanceJournal.journal.sign') }}
        </Button>
      </div>
    </template>
  </DetailSection>
</template>
