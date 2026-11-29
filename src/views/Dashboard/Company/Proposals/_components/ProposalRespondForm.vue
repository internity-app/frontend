<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { confirmThen } from '@/lib/confirm';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useRespondCompanyProposalMutation } from '@/hooks/Company/Proposals/proposal.mutations';
import FileAttachmentLink from '@/components/shared/FileAttachmentLink.vue';
import FileAttachmentPicker from '@/components/shared/FileAttachmentPicker.vue';
import { DetailCallout, DetailSection } from '@/components/ui/detail';
import { Check, Info, Loader2, RefreshCw, Send, X } from '@lucide/vue';
import type { ProposalDecision } from '@/types/School/PlacementProposals/placementProposal';
import type { CompanyProposal, CompanyProposalResponseItem } from '@/types/Company/Proposals/proposal';

const MAX_LETTER_SIZE = 10 * 1024 * 1024;

const props = defineProps<{
  proposal: CompanyProposal;
}>();

const { t } = useI18n();

interface ResponseRow {
  application_student_id: number;
  status: '' | ProposalDecision;
  notes: string;
}

interface RespondFormValues {
  responses: ResponseRow[];
}

const answerableStudents = computed(() => props.proposal.application_students.filter(
  (student) => student.disposition_status === 'Pending' && student.company_response_status === null,
));

const schema = computed(() => z.object({
  responses: z.array(z.object({
    application_student_id: z.number(),
    status: z.enum(['', 'Accepted', 'Rejected']),
    notes: z.string().max(1000, t('companyPortal.proposals.respond.validation.notesMax')),
  })).refine(
    (rows) => rows.some((row) => row.status !== ''),
    { message: t('companyPortal.proposals.respond.validation.atLeastOne') },
  ),
}));

const { handleSubmit, resetForm, values } = useZodForm<RespondFormValues>({
  schema,
  initialValues: { responses: [] },
});

const replyLetter = ref<File | null>(null);
const isReplacingReplyLetter = ref(false);

const answerableKey = computed(() => answerableStudents.value.map((student) => student.id).join(','));

watch(answerableKey, () => {
  resetForm({
    values: {
      responses: answerableStudents.value.map((student) => ({ application_student_id: student.id, status: '', notes: '' })),
    },
  });
  replyLetter.value = null;
  isReplacingReplyLetter.value = false;
}, { immediate: true });

const selectDecision = (index: number, decision: ProposalDecision) => {
  const row = values.responses[index];
  if (!row) return;
  row.status = row.status === decision ? '' : decision;
};

const selectAll = (decision: ProposalDecision) => {
  values.responses.forEach((row) => { row.status = decision; });
};

const onReplyLetterPicked = (file: File | null) => {
  if (!file) {
    replyLetter.value = null;
    return;
  }
  if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) {
    toast.error(t('companyPortal.proposals.respond.validation.replyLetterInvalidFormat'));
    return;
  }
  if (file.size > MAX_LETTER_SIZE) {
    toast.error(t('companyPortal.proposals.respond.validation.replyLetterTooLarge'));
    return;
  }
  replyLetter.value = file;
};

const { mutate: respond, isPending } = useRespondCompanyProposalMutation();

const onSubmit = handleSubmit((formValues) => {
  const responses = formValues.responses.flatMap<CompanyProposalResponseItem>((row) => (
    row.status === ''
      ? []
      : [{ application_student_id: row.application_student_id, status: row.status, notes: row.notes.trim() || null }]
  ));

  confirmThen(
    { title: t('ui.confirm.title'), message: t('companyPortal.proposals.respond.confirm', { count: responses.length }), variant: 'navy' },
    () => respond({ id: props.proposal.id, payload: { responses, reply_letter_file: replyLetter.value } }),
  );
});
</script>

<template>
  <DetailSection
    :title="t('companyPortal.proposals.respond.title')"
    :description="t('companyPortal.proposals.respond.description')"
    :icon="Send"
  >
    <div class="space-y-6">
      <DetailCallout variant="info" :icon="Info">
        {{ t('companyPortal.proposals.respond.finalDecisionNote') }}
      </DetailCallout>

      <DetailCallout v-if="answerableStudents.length === 0" variant="success">
        {{ t('companyPortal.proposals.respond.allAnswered') }}
      </DetailCallout>

      <form v-else class="space-y-6" @submit.prevent="onSubmit">
        <div v-if="answerableStudents.length > 1" class="flex justify-end gap-2">
          <Button type="button" size="sm" variant="outline" @click="selectAll('Accepted')">
            <Check class="w-4 h-4" />
            {{ t('companyPortal.proposals.respond.acceptAll') }}
          </Button>
          <Button type="button" size="sm" variant="outline" @click="selectAll('Rejected')">
            <X class="w-4 h-4" />
            {{ t('companyPortal.proposals.respond.rejectAll') }}
          </Button>
        </div>

        <div class="space-y-3">
          <div
            v-for="(student, index) in answerableStudents"
            :key="student.id"
            class="space-y-3 rounded-md border border-slate-200 p-4"
          >
            <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div class="flex min-w-0 flex-col gap-0.5">
                <span class="break-words font-bold text-navy-internity">{{ student.student?.full_name || '-' }}</span>
                <span class="flex gap-1.5 text-xs">
                  <span class="text-slate-400">{{ t('ui.studentIdentity.nis') }}</span>
                  <span class="text-slate-600">{{ student.student?.student_number || '-' }}</span>
                </span>
                <span v-if="student.student?.class" class="flex gap-1.5 text-xs">
                  <span class="text-slate-400">{{ t('ui.studentIdentity.class') }}</span>
                  <span class="text-slate-600">{{ student.student.class.name }}</span>
                </span>
              </div>
              <div class="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  :variant="values.responses?.[index]?.status === 'Accepted' ? 'teal' : 'outline'"
                  :aria-pressed="values.responses?.[index]?.status === 'Accepted'"
                  @click="selectDecision(index, 'Accepted')"
                >
                  <Check class="w-4 h-4" />
                  {{ t('companyPortal.proposals.respond.accept') }}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  :variant="values.responses?.[index]?.status === 'Rejected' ? 'destructive' : 'outline'"
                  :aria-pressed="values.responses?.[index]?.status === 'Rejected'"
                  @click="selectDecision(index, 'Rejected')"
                >
                  <X class="w-4 h-4" />
                  {{ t('companyPortal.proposals.respond.reject') }}
                </Button>
              </div>
            </div>

            <div v-if="values.responses[index]?.status" class="space-y-2">
              <Label>{{ t('companyPortal.proposals.respond.notes') }}</Label>
              <Textarea
                v-model="values.responses[index].notes"
                rows="2"
                :placeholder="t('companyPortal.proposals.respond.notesPlaceholder')"
              />
            </div>
          </div>
        </div>

        <div v-if="proposal.reply_letter_file?.file_path && !isReplacingReplyLetter" class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
          <div class="flex min-w-0 flex-wrap items-center gap-2">
            <span class="text-slate-600">{{ t('companyPortal.proposals.respond.replyLetterAttached') }}</span>
            <FileAttachmentLink
              :file="proposal.reply_letter_file"
              :label="proposal.reply_letter_file.file_name || t('companyPortal.proposals.detail.openReplyLetter')"
            />
          </div>
          <Button type="button" variant="outline" size="xs" @click="isReplacingReplyLetter = true">
            <RefreshCw class="size-3" />
            {{ t('companyPortal.proposals.respond.changeReplyLetter') }}
          </Button>
        </div>

        <div v-else class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <Label>{{ t('companyPortal.proposals.respond.replyLetter') }}</Label>
            <Button
              v-if="proposal.reply_letter_file?.file_path"
              type="button"
              variant="ghost"
              size="xs"
              @click="() => { isReplacingReplyLetter = false; replyLetter = null; }"
            >
              <X class="size-3" />
              {{ t('companyPortal.proposals.respond.cancelChangeReplyLetter') }}
            </Button>
          </div>
          <FileAttachmentPicker
            :model-value="replyLetter ? [replyLetter] : []"
            accept=".pdf,.jpg,.jpeg,.png"
            :hint="t('companyPortal.proposals.respond.replyLetterHint')"
            :max-files="1"
            @update:model-value="(files) => onReplyLetterPicked(files[0] ?? null)"
          />
        </div>

        <div class="flex justify-end border-t border-slate-100 pt-4">
          <Button type="submit" variant="navy" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
            <Send v-else class="w-4 h-4" />
            {{ t('companyPortal.proposals.respond.submit') }}
          </Button>
        </div>
      </form>
    </div>
  </DetailSection>
</template>
