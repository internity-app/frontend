<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { DateInput } from '@/components/ui/date-input';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { usePlacementFormOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useUpdateProposalDispositionMutation } from '@/hooks/School/PlacementProposals/placementProposal.mutations';
import { useAuthStore } from '@/lib/stores/auth';
import FileAttachmentPicker from '@/components/shared/FileAttachmentPicker.vue';
import { Check, Loader2, X } from '@lucide/vue';
import type { ProposalDecision, ProposalStudent } from '@/types/School/PlacementProposals/placementProposal';

const MAX_LETTER_SIZE = 10 * 1024 * 1024;

const props = defineProps<{
  open: boolean;
  decision: ProposalDecision;
  entry: ProposalStudent | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();
const authStore = useAuthStore();

const isAccept = computed(() => props.decision === 'Accepted');

const schema = computed(() => z.object({
  notes: z.string().max(2000, t('schoolPlacement.proposals.disposition.validation.notesMax')),
  school_supervisor_id: z.number().nullable(),
  start_date: z.string(),
  end_date: z.string(),
}).refine(
  (v) => !v.start_date || !v.end_date || v.end_date >= v.start_date,
  { message: t('schoolPlacement.proposals.disposition.validation.endBeforeStart'), path: ['end_date'] },
));

interface DispositionFormValues {
  notes: string;
  school_supervisor_id: number | null;
  start_date: string;
  end_date: string;
}

const { handleSubmit, resetForm, values } = useZodForm<DispositionFormValues>({
  schema,
  initialValues: { notes: '', school_supervisor_id: null, start_date: '', end_date: '' },
});

const supervisorSearch = ref('');
const replyLetter = ref<File | null>(null);
const replyLetterError = ref<string | null>(null);

watch(() => props.open, (isOpen) => {
  if (!isOpen) return;
  resetForm();
  supervisorSearch.value = '';
  replyLetter.value = null;
  replyLetterError.value = null;
});

const onReplyLetterPicked = (file: File | null) => {
  if (!file) {
    replyLetter.value = null;
    replyLetterError.value = null;
    return;
  }
  if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) {
    replyLetterError.value = t('schoolPlacement.proposals.disposition.replyLetterInvalidFormat');
    return;
  }
  if (file.size > MAX_LETTER_SIZE) {
    replyLetterError.value = t('schoolPlacement.proposals.disposition.replyLetterTooLarge');
    return;
  }
  replyLetterError.value = null;
  replyLetter.value = file;
};

const optionsEnabled = computed(() => props.open && isAccept.value && authStore.hasPermission('placements:create'));
const optionParams = computed(() => ({ supervisor_search: supervisorSearch.value || undefined }));
const { data: formOptions, isFetching: isFetchingOptions } = usePlacementFormOptionsQuery(optionsEnabled, optionParams);

const supervisorOptions = computed(() => (formOptions.value?.data?.supervisors ?? []).map((o) => ({
  value: o.id,
  label: [o.employee_number, o.name].filter(Boolean).join(' - '),
})));

const { mutate: updateDisposition, isPending } = useUpdateProposalDispositionMutation();

const onSubmit = handleSubmit((formValues) => {
  if (!props.entry) return;
  const notes = formValues.notes.trim() || null;
  const payload = isAccept.value
    ? {
        status: props.decision,
        notes,
        school_supervisor_id: formValues.school_supervisor_id,
        start_date: formValues.start_date || null,
        end_date: formValues.end_date || null,
      }
    : { status: props.decision, notes, reply_letter_file: replyLetter.value };

  updateDisposition({ studentEntryId: props.entry.id, payload }, { onSuccess: () => emit('update:open', false) });
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ isAccept ? t('schoolPlacement.proposals.disposition.acceptTitle') : t('schoolPlacement.proposals.disposition.rejectTitle') }}</DialogTitle>
        <DialogDescription class="flex flex-col gap-0.5">
          <span class="font-bold text-navy-internity">{{ entry?.student?.full_name || '-' }}</span>
          <span v-if="entry?.student?.student_number" class="flex gap-1.5 text-xs">
            <span class="text-slate-400">{{ t('ui.studentIdentity.nis') }}</span>
            <span class="text-slate-600">{{ entry.student.student_number }}</span>
          </span>
        </DialogDescription>
      </DialogHeader>

      <form id="proposal-disposition-form" class="space-y-4" @submit.prevent="onSubmit">
        <template v-if="isAccept">
          <div class="space-y-2">
            <Label>{{ t('schoolPlacement.proposals.disposition.supervisor') }}</Label>
            <AsyncSelect
              v-model:search="supervisorSearch"
              :model-value="values.school_supervisor_id"
              :options="supervisorOptions"
              :loading="isFetchingOptions"
              :placeholder="t('schoolPlacement.proposals.disposition.supervisorAuto')"
              clearable
              @update:model-value="(val) => { values.school_supervisor_id = val === null ? null : Number(val); }"
            />
          </div>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div class="space-y-2">
              <Label>{{ t('schoolPlacement.proposals.disposition.startDate') }}</Label>
              <DateInput v-model="values.start_date" />
            </div>

            <div class="space-y-2">
              <Label>{{ t('schoolPlacement.proposals.disposition.endDate') }}</Label>
              <DateInput v-model="values.end_date" />
            </div>
          </div>
          <p class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.disposition.autoHint') }}</p>
        </template>

        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.proposals.disposition.notes') }}</Label>
          <Textarea v-model="values.notes" rows="3" :placeholder="t('schoolPlacement.proposals.disposition.notesPlaceholder')" />
          <p v-if="!isAccept" class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.disposition.rejectHint') }}</p>
        </div>

        <div v-if="!isAccept" class="space-y-2">
          <Label>{{ t('schoolPlacement.proposals.disposition.replyLetter') }}</Label>
          <FileAttachmentPicker
            :model-value="replyLetter ? [replyLetter] : []"
            accept=".pdf,.jpg,.jpeg,.png"
            :hint="t('schoolPlacement.proposals.disposition.replyLetterHint')"
            :max-files="1"
            @update:model-value="(files) => onReplyLetterPicked(files[0] ?? null)"
          />
          <p v-if="replyLetterError" class="text-sm text-destructive">{{ replyLetterError }}</p>
        </div>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" form="proposal-disposition-form" :variant="isAccept ? 'teal' : 'destructive'" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Check v-else class="w-4 h-4" />
          {{ isAccept ? t('schoolPlacement.proposals.disposition.acceptSubmit') : t('schoolPlacement.proposals.disposition.rejectSubmit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
