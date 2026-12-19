<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { useAuthStore } from '@/lib/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { formatDateTimeShort } from '@/lib/date';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DetailCallout, DetailSection } from '@/components/ui/detail';
import {
  useExportSchoolGuidancePdfMutation,
  useSignSchoolGuidanceJournalMutation,
  useUpdateSchoolGuidanceReportTitleMutation,
} from '@/hooks/School/GuidanceEntries/guidanceEntry.mutations';
import { BookCheck, BookOpen, Download, Loader2, Pencil, Save, Stamp } from '@lucide/vue';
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

const isSigned = computed(() => !!props.status?.is_signed);
const canSignJournal = computed(() => canApprove.value && (props.status?.can_sign ?? !isSigned.value));
const hasActions = computed(() => canRead.value || canSignJournal.value);
const isEditable = computed(() => canEditTitle.value && !isSigned.value);
const displayTitle = computed(() => props.reportTitle?.trim() || '');

const isEditDialogOpen = ref(false);

const schema = computed(() => z.object({
  report_title: z
    .string({ error: t('guidanceJournal.reportTitle.validation.required') })
    .trim()
    .min(1, t('guidanceJournal.reportTitle.validation.required'))
    .max(GUIDANCE_REPORT_TITLE_MAX_LENGTH, t('guidanceJournal.reportTitle.validation.max', { max: GUIDANCE_REPORT_TITLE_MAX_LENGTH })),
}));

const { handleSubmit, resetForm, values } = useZodForm<{ report_title: string }>({
  schema,
  initialValues: { report_title: props.reportTitle ?? '' },
});

watch(isEditDialogOpen, (open) => {
  if (open) {
    resetForm({ values: { report_title: props.reportTitle ?? '' } });
  }
});

const { mutate: updateTitle, isPending: isSavingTitle } = useUpdateSchoolGuidanceReportTitleMutation();
const { mutate: signJournal, isPending: isSigning } = useSignSchoolGuidanceJournalMutation();
const { mutate: exportPdf, isPending: isExporting } = useExportSchoolGuidancePdfMutation();

const onSaveTitle = handleSubmit((formValues) => {
  updateTitle(
    { placementId: props.placementId, payload: { report_title: formValues.report_title.trim() } },
    {
      onSuccess: (res) => {
        resetForm({ values: { report_title: res.data.report_title ?? formValues.report_title.trim() } });
        isEditDialogOpen.value = false;
      },
    },
  );
});

const handleSignJournal = () => {
  confirmThen({
    title: t('guidanceJournal.journal.signConfirmTitle'),
    message: t('guidanceJournal.journal.signConfirmMessage'),
    variant: 'navy',
  }, () => signJournal(props.placementId));
};
</script>

<template>
  <DetailSection :title="t('guidanceJournal.journal.title')" :description="t('guidanceJournal.journal.subtitle')" :icon="BookCheck">
    <div class="space-y-4">
      <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-2">
            <span class="flex size-7 items-center justify-center rounded-lg bg-teal-soft-internity/35 text-teal-internity">
              <BookOpen class="size-4" />
            </span>
            <span class="text-xs font-semibold text-slate-500">{{ t('guidanceJournal.reportTitle.label') }}</span>
          </div>
          <Badge :variant="isSigned ? 'success' : 'warning'">
            {{ isSigned ? t('guidanceJournal.journal.approved') : t('guidanceJournal.journal.notApproved') }}
          </Badge>
        </div>

        <button
          v-if="isEditable"
          type="button"
          class="mt-3 flex w-full cursor-pointer items-start justify-between gap-3 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-slate-50"
          @click="isEditDialogOpen = true"
        >
          <span
            class="text-sm leading-relaxed"
            :class="displayTitle ? 'font-semibold text-navy-internity' : 'italic text-slate-400'"
          >
            {{ displayTitle || t('guidanceJournal.journal.titleNotSet') }}
          </span>
          <Pencil class="mt-0.5 size-4 shrink-0 text-teal-internity" />
        </button>

        <p
          v-else
          class="mt-3 px-2 py-1 text-sm leading-relaxed"
          :class="displayTitle ? 'font-semibold text-navy-internity' : 'italic text-slate-400'"
        >
          {{ displayTitle || '-' }}
        </p>
      </div>

      <DetailCallout :variant="isSigned ? 'success' : 'warning'" :title="t('guidanceJournal.journal.statusLabel')">
        <template v-if="isSigned">
          {{ t('guidanceJournal.journal.approvedBy', { name: status?.signer?.full_name || '-', date: formatDateTimeShort(status?.signed_at) }) }}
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
        <Button v-if="canSignJournal" type="button" variant="navy" :disabled="isSigning" @click="handleSignJournal">
          <Loader2 v-if="isSigning" class="w-4 h-4 animate-spin" />
          <Stamp v-else class="w-4 h-4" />
          {{ t('guidanceJournal.journal.sign') }}
        </Button>
      </div>
    </template>
  </DetailSection>

  <Dialog v-model:open="isEditDialogOpen">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('guidanceJournal.reportTitle.label') }}</DialogTitle>
        <DialogDescription>{{ t('guidanceJournal.journal.editTitleDescription') }}</DialogDescription>
      </DialogHeader>

      <form class="space-y-4" @submit.prevent="onSaveTitle">
        <div class="space-y-2">
          <Label for="school_guidance_report_title">{{ t('guidanceJournal.reportTitle.label') }}</Label>
          <Input
            id="school_guidance_report_title"
            v-model="values.report_title"
            :maxlength="GUIDANCE_REPORT_TITLE_MAX_LENGTH"
            :placeholder="t('guidanceJournal.reportTitle.placeholder')"
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" :disabled="isSavingTitle" @click="isEditDialogOpen = false">
            {{ t('common.actions.cancel') }}
          </Button>
          <Button type="submit" variant="navy" :disabled="isSavingTitle">
            <Loader2 v-if="isSavingTitle" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            {{ t('guidanceJournal.journal.saveTitle') }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
