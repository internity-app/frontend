<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { formatDateTimeShort } from '@/lib/date';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import {
  useExportSchoolGuidancePdfMutation,
  useSignSchoolGuidanceJournalMutation,
  useUpdateSchoolGuidanceReportTitleMutation,
} from '@/hooks/School/GuidanceEntries/guidanceEntry.mutations';
import { Download, Loader2, Save, Stamp } from '@lucide/vue';
import { GUIDANCE_REPORT_TITLE_MAX_LENGTH } from '@/types/Student/GuidanceEntries/guidanceEntry';
import type { GuidanceJournal } from '@/types/Student/GuidanceEntries/guidanceEntry';

const props = defineProps<{
  placementId: number;
  reportTitle: string | null;
}>();

const { t } = useI18n();
const authStore = useAuthStore();

const canApprove = computed(() => authStore.hasPermission('guidance-journals:approve'));
const canRead = computed(() => authStore.hasPermission('guidance-journals:read'));
const canEditTitle = computed(() => canApprove.value
  || authStore.hasPermission('guidance-journals:update')
  || authStore.hasPermission('guidance-journals:create'));

/**
 * Backend tidak punya endpoint baca jurnal, jadi status pengesahan hanya diketahui dari respons aksi di halaman ini.
 */
const journal = ref<GuidanceJournal | null>(null);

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
  <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
    <div class="space-y-1">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('guidanceJournal.journal.title') }}</h3>
      <p class="text-sm text-slate-500">{{ t('guidanceJournal.journal.subtitle') }}</p>
    </div>

    <form v-if="canEditTitle" class="flex flex-col gap-3 md:flex-row md:items-start" @submit.prevent="onSaveTitle">
      <FormField v-slot="{ componentField }" name="report_title">
        <FormItem class="flex-1">
          <FormLabel>{{ t('guidanceJournal.reportTitle.label') }}</FormLabel>
          <FormControl>
            <Input v-bind="componentField" :placeholder="t('guidanceJournal.reportTitle.placeholder')" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>
      <Button type="submit" variant="navyOutline" class="md:mt-6" :disabled="isSavingTitle">
        <Loader2 v-if="isSavingTitle" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ t('guidanceJournal.journal.saveTitle') }}
      </Button>
    </form>

    <div class="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
      <template v-if="journal">
        <div class="flex flex-wrap items-center gap-2">
          <p class="text-xs text-slate-500">{{ t('guidanceJournal.journal.statusLabel') }}</p>
          <Badge :variant="journal.is_signed ? 'success' : 'warning'" class="px-2.5 py-1">
            {{ journal.is_signed ? t('guidanceJournal.journal.approved') : t('guidanceJournal.journal.notApproved') }}
          </Badge>
        </div>
        <p v-if="journal.is_signed" class="text-xs text-slate-600">
          {{ t('guidanceJournal.journal.approvedBy', { name: journal.signer?.full_name || '-', date: formatDateTimeShort(journal.signed_at) }) }}
        </p>
      </template>
      <p class="text-xs text-slate-500">{{ t('guidanceJournal.journal.statusNote') }}</p>
      <p class="text-xs text-slate-500">{{ t('guidanceJournal.journal.pdfNote') }}</p>
    </div>

    <div class="flex flex-col gap-2 md:flex-row md:justify-end">
      <Button v-if="canRead" type="button" variant="tealOutline" :disabled="isExporting" @click="exportPdf(placementId)">
        <Loader2 v-if="isExporting" class="w-4 h-4 animate-spin" />
        <Download v-else class="w-4 h-4" />
        {{ t('guidanceJournal.journal.downloadPdf') }}
      </Button>
      <Button v-if="canApprove && !journal?.is_signed" type="button" variant="navy" :disabled="isSigning" @click="handleSignJournal">
        <Loader2 v-if="isSigning" class="w-4 h-4 animate-spin" />
        <Stamp v-else class="w-4 h-4" />
        {{ t('guidanceJournal.journal.sign') }}
      </Button>
    </div>
  </div>
</template>
