<script setup lang="ts">
import { computed, h, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import FileAttachmentPicker from '@/components/ui/FileAttachmentPicker.vue';
import { Button } from '@/components/ui/button';
import FileAttachmentLink from '@/components/ui/FileAttachmentLink.vue';
import { Badge } from '@/components/ui/badge';
import ProposalDispositionDialog from './_components/ProposalDispositionDialog.vue';
import ProposalReviewDialog from './_components/ProposalReviewDialog.vue';
import { usePlacementProposalDetailQuery } from '@/hooks/School/PlacementProposals/placementProposal.queries';
import {
  useSendProposalToCompanyMutation,
  useUploadProposalLetterMutation,
  useUploadProposalReplyLetterMutation,
} from '@/hooks/School/PlacementProposals/placementProposal.mutations';
import { useAuthStore } from '@/stores/auth';
import { formatDate, formatDateTime } from '@/lib/date';
import { Check, ClipboardCheck, FileText, Loader2, Mail, Paperclip, UploadCloud, X } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import { PROPOSAL_DISPOSITION_VARIANTS, PROPOSAL_STATUS_VARIANTS } from '@/types/School/PlacementProposals/placementProposal';
import type { ProposalDecision, ProposalStudent } from '@/types/School/PlacementProposals/placementProposal';

/** Mengikuti UploadProposalLetterRequest di backend: mimes:pdf,jpg,jpeg,png, max:10240 (KB). */
const MAX_LETTER_SIZE = 10 * 1024 * 1024;

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const proposalId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = usePlacementProposalDetailQuery(proposalId);
const proposal = computed(() => data.value?.data ?? null);

const canReview = computed(() => authStore.hasPermission('placements:approve') && proposal.value?.status === 'Submitted');
const canUpdate = computed(() => authStore.hasPermission('placements:update') && proposal.value?.status === 'Received');
const canUploadLetter = computed(() => (
  authStore.hasPermission('placements:create')
  && !canReview.value
  && (proposal.value?.status === 'Submitted' || proposal.value?.status === 'Received')
));

const canManageCompanyStep = computed(() => authStore.hasPermission('placements:update') || authStore.hasPermission('placements:create'));
const canSendToCompany = computed(() => canManageCompanyStep.value && proposal.value?.status === 'Received');
const canUploadReplyLetter = computed(() => (
  canManageCompanyStep.value
  && (proposal.value?.status === 'Received' || proposal.value?.status === 'Processed')
));
const showCompanyStep = computed(() => (
  !!proposal.value
  && (proposal.value.status === 'Received' || proposal.value.status === 'Processed' || !!proposal.value.sent_to_company_at)
));

const reviewOpen = ref(false);

const { mutate: uploadLetter, isPending: isUploading } = useUploadProposalLetterMutation();
const { mutate: sendToCompany, isPending: isSending } = useSendProposalToCompanyMutation();
const { mutate: uploadReplyLetter, isPending: isUploadingReply } = useUploadProposalReplyLetterMutation();
const letterFile = ref<File | null>(null);
const letterError = ref<string | null>(null);
const replyLetterFile = ref<File | null>(null);
const replyLetterError = ref<string | null>(null);

const validateLetter = (file: File): string | null => {
  if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) return t('schoolPlacement.proposals.detail.letterInvalidFormat');
  if (file.size > MAX_LETTER_SIZE) return t('schoolPlacement.proposals.detail.letterTooLarge');
  return null;
};

const onReplyLetterPicked = (file: File | null) => {
  if (!file) {
    replyLetterFile.value = null;
    replyLetterError.value = null;
    return;
  }
  const error = validateLetter(file);
  replyLetterError.value = error;
  if (!error) replyLetterFile.value = file;
};

const onLetterPicked = (file: File | null) => {
  if (!file) {
    letterFile.value = null;
    letterError.value = null;
    return;
  }
  const error = validateLetter(file);
  letterError.value = error;
  if (!error) letterFile.value = file;
};

const submitReplyLetter = () => {
  if (!replyLetterFile.value || !proposalId.value) return;
  uploadReplyLetter({ id: proposalId.value, file: replyLetterFile.value }, { onSuccess: () => { replyLetterFile.value = null; } });
};

const submitLetter = () => {
  if (!letterFile.value || !proposalId.value) return;
  uploadLetter({ id: proposalId.value, file: letterFile.value }, { onSuccess: () => { letterFile.value = null; } });
};

const dialogOpen = ref(false);
const dialogDecision = ref<ProposalDecision>('Accepted');
const dialogEntry = ref<ProposalStudent | null>(null);

const openDisposition = (entry: ProposalStudent, decision: ProposalDecision) => {
  dialogEntry.value = entry;
  dialogDecision.value = decision;
  dialogOpen.value = true;
};

const columns = computed<ColumnDef<ProposalStudent>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolPlacement.proposals.columns.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    id: 'student',
    header: t('schoolPlacement.proposals.detail.columns.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student?.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.student?.student_number || '-'),
    ]),
  },
  {
    id: 'class',
    header: t('schoolPlacement.proposals.detail.columns.class'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, row.original.student?.class?.name || '-'),
  },
  {
    id: 'disposition',
    header: t('schoolPlacement.proposals.detail.columns.disposition'),
    cell: ({ row }) => h('div', { class: 'flex flex-col items-start gap-1' }, [
      h(Badge, { variant: PROPOSAL_DISPOSITION_VARIANTS[row.original.disposition_status] }, () => t(`schoolPlacement.proposals.disposition.status.${row.original.disposition_status}`)),
      row.original.disposition_notes ? h('span', { class: 'text-xs text-slate-500' }, row.original.disposition_notes) : null,
    ]),
  },
  {
    id: 'companyAnswer',
    header: t('schoolPlacement.proposals.detail.columns.companyAnswer'),
    cell: ({ row }) => {
      const entry = row.original;
      if (!entry.company_response_status) {
        return h('span', { class: 'text-xs text-slate-500' }, entry.answer_source === 'school'
          ? t('schoolPlacement.proposals.detail.answerSource.school')
          : t('schoolPlacement.proposals.detail.companyAnswerNone'));
      }
      return h('div', { class: 'flex flex-col items-start gap-1' }, [
        h(Badge, { variant: PROPOSAL_DISPOSITION_VARIANTS[entry.company_response_status] }, () => t(`schoolPlacement.proposals.disposition.status.${entry.company_response_status}`)),
        entry.company_response_notes ? h('span', { class: 'text-xs text-slate-500' }, entry.company_response_notes) : null,
        entry.company_responded_at ? h('span', { class: 'text-xs text-slate-400' }, formatDateTime(entry.company_responded_at)) : null,
      ]);
    },
  },
  {
    id: 'actions',
    header: t('schoolPlacement.proposals.columns.actions'),
    cell: ({ row }) => {
      const entry = row.original;
      if (entry.disposition_status === 'Pending') {
        if (!canUpdate.value) return null;
        return h('div', { class: 'flex gap-2' }, [
          h(Button, { variant: 'success', size: 'sm', onClick: () => openDisposition(entry, 'Accepted') }, () => [h(Check, { class: 'w-4 h-4' }), t('schoolPlacement.proposals.detail.accept')]),
          h(Button, { variant: 'destructive', size: 'sm', onClick: () => openDisposition(entry, 'Rejected') }, () => [h(X, { class: 'w-4 h-4' }), t('schoolPlacement.proposals.detail.reject')]),
        ]);
      }
      if (entry.internship_placement_id) {
        return h(Button, {
          variant: 'outline',
          size: 'sm',
          onClick: () => router.push({ name: 'school.placements.detail', params: { id: entry.internship_placement_id as number } }),
        }, () => t('schoolPlacement.proposals.detail.viewPlacement'));
      }
      return null;
    },
  },
]);
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="proposal?.proposal_number || t('schoolPlacement.proposals.detail.title')"
      :subtitle="t('schoolPlacement.proposals.detail.subtitle')"
      backUrl="/dashboard/school/placement-proposals"
      :icon="FileText"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <template v-else-if="proposal">
      <section class="bg-white rounded-md border shadow-sm p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-bold text-navy-internity">{{ proposal.company?.name || '-' }}</h2>
          <Badge :variant="PROPOSAL_STATUS_VARIANTS[proposal.status]">{{ t(`schoolPlacement.proposals.status.${proposal.status}`) }}</Badge>
        </div>

        <dl class="grid grid-cols-1 gap-4 text-sm md:grid-cols-3">
          <div>
            <dt class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.detail.period') }}</dt>
            <dd class="font-semibold text-navy-internity">{{ proposal.internship_period?.name || '-' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.detail.createdAt') }}</dt>
            <dd class="font-semibold text-navy-internity">{{ formatDate(proposal.created_at) }}</dd>
          </div>
          <div v-if="proposal.company_branch">
            <dt class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.detail.branch') }}</dt>
            <dd class="font-semibold text-navy-internity">{{ proposal.company_branch.name }}</dd>
          </div>
          <div v-if="proposal.proposer?.full_name">
            <dt class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.detail.proposedBy') }}</dt>
            <dd class="font-semibold text-navy-internity">{{ proposal.proposer.full_name }}</dd>
          </div>
          <div v-if="proposal.reviewer?.full_name">
            <dt class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.detail.reviewedBy') }}</dt>
            <dd class="font-semibold text-navy-internity">{{ proposal.reviewer.full_name }}</dd>
          </div>
          <div v-if="proposal.rejection_reason" class="md:col-span-3">
            <dt class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.detail.rejectionReason') }}</dt>
            <dd class="text-destructive">{{ proposal.rejection_reason }}</dd>
          </div>
          <div v-if="proposal.notes" class="md:col-span-3">
            <dt class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.detail.notes') }}</dt>
            <dd class="text-slate-700">{{ proposal.notes }}</dd>
          </div>
        </dl>

        <div class="flex flex-wrap items-center gap-3 border-t pt-4">
          <p class="flex items-center gap-2 text-sm text-slate-600">
            <FileAttachmentLink
              v-if="proposal.application_file?.file_path"
              :file="proposal.application_file"
              :label="proposal.application_file.file_name || t('schoolPlacement.proposals.detail.openLetter')"
            />
            <template v-else>
              <Paperclip class="w-4 h-4" />
              {{ proposal.application_file?.file_name || t('schoolPlacement.proposals.detail.noLetter') }}
            </template>
          </p>
        </div>
        <div v-if="canUploadLetter" class="space-y-3">
          <FileAttachmentPicker
            :model-value="letterFile ? [letterFile] : []"
            accept=".pdf,.jpg,.jpeg,.png"
            :hint="t('schoolPlacement.proposals.detail.uploadHint')"
            :max-files="1"
            :disabled="isUploading"
            @update:model-value="(files) => onLetterPicked(files[0] ?? null)"
          />
          <p v-if="letterError" class="text-sm text-destructive">{{ letterError }}</p>
          <Button variant="navy" size="sm" :disabled="!letterFile || isUploading" @click="submitLetter">
            <Loader2 v-if="isUploading" class="w-4 h-4 animate-spin" />
            <UploadCloud v-else class="w-4 h-4" />
            {{ proposal.application_file ? t('schoolPlacement.proposals.detail.replaceLetter') : t('schoolPlacement.proposals.detail.uploadLetter') }}
          </Button>
        </div>

        <div v-if="showCompanyStep" class="space-y-3 border-t pt-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="text-sm font-bold text-navy-internity">{{ t('schoolPlacement.proposals.detail.companyStepTitle') }}</h3>
              <p class="text-sm text-slate-600">
                {{ proposal.sent_to_company_at
                  ? t('schoolPlacement.proposals.detail.sentToCompanyAt', { date: formatDateTime(proposal.sent_to_company_at) })
                  : t('schoolPlacement.proposals.detail.notSentToCompany') }}
              </p>
            </div>
            <Button v-if="canSendToCompany" variant="navy" size="sm" :disabled="isSending" @click="proposalId && sendToCompany(proposalId)">
              <Loader2 v-if="isSending" class="w-4 h-4 animate-spin" />
              <Mail v-else class="w-4 h-4" />
              {{ proposal.sent_to_company_at ? t('schoolPlacement.proposals.detail.resendToCompany') : t('schoolPlacement.proposals.detail.sendToCompany') }}
            </Button>
          </div>
          <p v-if="canSendToCompany" class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.detail.sendToCompanyHint') }}</p>

          <div class="flex flex-wrap items-center gap-3">
            <p class="flex items-center gap-2 text-sm text-slate-600">
              <span class="font-semibold text-navy-internity">{{ t('schoolPlacement.proposals.detail.replyLetterTitle') }}:</span>
              <FileAttachmentLink
                v-if="proposal.reply_letter_file?.file_path"
                :file="proposal.reply_letter_file"
                :label="proposal.reply_letter_file.file_name || t('schoolPlacement.proposals.detail.openReplyLetter')"
              />
              <template v-else>
                <Paperclip class="w-4 h-4" />
                {{ t('schoolPlacement.proposals.detail.noReplyLetter') }}
              </template>
            </p>
            <Badge v-if="proposal.reply_letter_status" :variant="proposal.reply_letter_status === 'attached' ? 'success' : 'warning'">
              {{ t(`schoolPlacement.proposals.detail.replyLetterStatus.${proposal.reply_letter_status}`) }}
            </Badge>
          </div>
          <div v-if="canUploadReplyLetter" class="space-y-3">
            <FileAttachmentPicker
              :model-value="replyLetterFile ? [replyLetterFile] : []"
              accept=".pdf,.jpg,.jpeg,.png"
              :hint="t('schoolPlacement.proposals.detail.uploadHint')"
              :max-files="1"
              :disabled="isUploadingReply"
              @update:model-value="(files) => onReplyLetterPicked(files[0] ?? null)"
            />
            <p v-if="replyLetterError" class="text-sm text-destructive">{{ replyLetterError }}</p>
            <Button variant="navy" size="sm" :disabled="!replyLetterFile || isUploadingReply" @click="submitReplyLetter">
              <Loader2 v-if="isUploadingReply" class="w-4 h-4 animate-spin" />
              <UploadCloud v-else class="w-4 h-4" />
              {{ proposal.reply_letter_file ? t('schoolPlacement.proposals.detail.replaceReplyLetter') : t('schoolPlacement.proposals.detail.uploadReplyLetter') }}
            </Button>
          </div>
        </div>

        <div v-if="canReview" class="flex flex-wrap items-center gap-3 border-t pt-4">
          <Button variant="navy" size="sm" @click="reviewOpen = true">
            <ClipboardCheck class="w-4 h-4" />
            {{ t('schoolPlacement.proposals.detail.review') }}
          </Button>
        </div>
      </section>

      <section class="space-y-3">
        <h2 class="text-lg font-bold text-navy-internity">{{ t('schoolPlacement.proposals.detail.studentsTitle') }}</h2>
        <BaseTable :columns="columns" :data="proposal.application_students" :is-loading="false" />
      </section>
    </template>

    <ProposalDispositionDialog v-model:open="dialogOpen" :decision="dialogDecision" :entry="dialogEntry" />
    <ProposalReviewDialog v-model:open="reviewOpen" :proposal-id="proposalId" :current-file-name="proposal?.application_file?.file_name ?? null" :current-number="proposal?.proposal_number ?? null" />
  </div>
</template>
