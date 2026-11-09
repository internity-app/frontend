<script setup lang="ts">
import { computed, h, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import BaseTable from '@/components/ui/BaseTable.vue';
import {
  DetailCallout,
  DetailEmptyState,
  DetailField,
  DetailFieldGrid,
  DetailHero,
  DetailLayout,
  DetailLoading,
  DetailMetaItem,
  DetailPage,
  DetailSection,
  DetailTopBar,
} from '@/components/ui/detail';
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
import { Building2, CalendarRange, Check, ClipboardCheck, FileText, Loader2, Mail, Paperclip, UploadCloud, UserRound, Users, X } from '@lucide/vue';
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
  (authStore.hasPermission('placements:update') || authStore.hasPermission('placements:create'))
  && (proposal.value?.status === 'Submitted' || proposal.value?.status === 'Received' || proposal.value?.status === 'Processed')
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
          h(Button, { variant: 'teal', size: 'sm', onClick: () => openDisposition(entry, 'Accepted') }, () => [h(Check, { class: 'w-4 h-4' }), t('schoolPlacement.proposals.detail.accept')]),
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
  <DetailPage>
    <DetailTopBar
      :title="t('schoolPlacement.proposals.detail.title')"
      :subtitle="t('schoolPlacement.proposals.detail.subtitle')"
      back-url="/dashboard/school/placement-proposals"
      :icon="FileText"
    >
      <template v-if="proposal && canReview" #actions>
        <Button variant="navy" @click="reviewOpen = true">
          <ClipboardCheck class="w-4 h-4" />
          {{ t('schoolPlacement.proposals.detail.review') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoading" :sections="3" />

    <template v-else-if="proposal">
      <DetailHero
        :title="proposal.company?.name || '-'"
        :eyebrow="proposal.proposal_number || t('schoolPlacement.proposals.noNumber')"
        :subtitle="proposal.company_branch?.name"
        :icon="Building2"
      >
        <template #badges>
          <Badge :variant="PROPOSAL_STATUS_VARIANTS[proposal.status]">{{ t(`schoolPlacement.proposals.status.${proposal.status}`) }}</Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('schoolPlacement.proposals.detail.period')" :value="proposal.internship_period?.name" :icon="CalendarRange" />
          <DetailMetaItem :label="t('schoolPlacement.proposals.detail.createdAt')" :value="formatDate(proposal.created_at)" :icon="CalendarRange" />
          <DetailMetaItem :label="t('schoolPlacement.proposals.detail.proposedBy')" :value="proposal.proposer?.full_name" :icon="UserRound" />
          <DetailMetaItem
            :label="t('schoolPlacement.proposals.columns.students')"
            :value="t('schoolPlacement.proposals.studentsTotal', { count: proposal.application_students.length })"
            :icon="Users"
          />
        </template>
      </DetailHero>

      <DetailLayout>
        <DetailCallout v-if="proposal.rejection_reason" variant="danger" :title="t('schoolPlacement.proposals.detail.rejectionReason')">
          {{ proposal.rejection_reason }}
        </DetailCallout>

        <DetailSection
          :title="t('schoolPlacement.proposals.detail.sections.info')"
          :description="t('schoolPlacement.proposals.detail.sections.infoDescription')"
          :icon="FileText"
        >
          <DetailFieldGrid :columns="3">
            <DetailField :label="t('schoolPlacement.proposals.detail.period')" :value="proposal.internship_period?.name" />
            <DetailField :label="t('schoolPlacement.proposals.detail.createdAt')" :value="formatDate(proposal.created_at)" />
            <DetailField :label="t('schoolPlacement.proposals.detail.proposedBy')" :value="proposal.proposer?.full_name" />
            <DetailField
              :label="t('schoolPlacement.proposals.detail.branch')"
              :value="`${proposal.company?.name || '-'} - ${proposal.company_branch?.name || t('schoolPlacement.proposals.detail.branchNone')}`"
            />
            <DetailField :label="t('schoolPlacement.proposals.detail.major')" :value="proposal.major?.name" />
            <DetailField v-if="proposal.reviewer?.full_name" :label="t('schoolPlacement.proposals.detail.reviewedBy')" :value="proposal.reviewer.full_name" />
          </DetailFieldGrid>

          <DetailCallout v-if="proposal.notes" class="mt-6" :title="t('schoolPlacement.proposals.detail.notes')">
            {{ proposal.notes }}
          </DetailCallout>
        </DetailSection>

        <DetailSection
          :title="t('schoolPlacement.proposals.detail.sections.documents')"
          :description="t('schoolPlacement.proposals.detail.sections.documentsDescription')"
          :icon="Paperclip"
        >
          <div class="space-y-6">
            <div class="space-y-4">
              <DetailFieldGrid :columns="1">
                <DetailField :label="t('schoolPlacement.proposals.detail.letterTitle')">
                  <FileAttachmentLink
                    v-if="proposal.application_file?.file_path"
                    :file="proposal.application_file"
                    :label="proposal.application_file.file_name || t('schoolPlacement.proposals.detail.openLetter')"
                  />
                  <span v-else class="font-normal text-slate-500">
                    {{ proposal.application_file?.file_name || t('schoolPlacement.proposals.detail.noLetter') }}
                  </span>
                </DetailField>
              </DetailFieldGrid>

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
            </div>

            <div v-if="showCompanyStep" class="space-y-4 border-t border-slate-100 pt-6">
              <DetailFieldGrid :columns="1">
                <DetailField :label="t('schoolPlacement.proposals.detail.replyLetterTitle')">
                  <div class="flex flex-wrap items-center gap-3">
                    <FileAttachmentLink
                      v-if="proposal.reply_letter_file?.file_path"
                      :file="proposal.reply_letter_file"
                      :label="proposal.reply_letter_file.file_name || t('schoolPlacement.proposals.detail.openReplyLetter')"
                    />
                    <span v-else class="font-normal text-slate-500">{{ t('schoolPlacement.proposals.detail.noReplyLetter') }}</span>
                    <Badge v-if="proposal.reply_letter_status" :variant="proposal.reply_letter_status === 'attached' ? 'success' : 'warning'">
                      {{ t(`schoolPlacement.proposals.detail.replyLetterStatus.${proposal.reply_letter_status}`) }}
                    </Badge>
                  </div>
                </DetailField>
              </DetailFieldGrid>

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
          </div>
        </DetailSection>

        <DetailSection
          v-if="showCompanyStep"
          :title="t('schoolPlacement.proposals.detail.sections.company')"
          :description="t('schoolPlacement.proposals.detail.sections.companyDescription')"
          :icon="Mail"
        >
          <template v-if="canSendToCompany" #action>
            <Button variant="navy" size="sm" :disabled="isSending" @click="proposalId && sendToCompany(proposalId)">
              <Loader2 v-if="isSending" class="w-4 h-4 animate-spin" />
              <Mail v-else class="w-4 h-4" />
              {{ proposal.sent_to_company_at ? t('schoolPlacement.proposals.detail.resendToCompany') : t('schoolPlacement.proposals.detail.sendToCompany') }}
            </Button>
          </template>

          <div class="space-y-4">
            <DetailCallout
              :variant="proposal.sent_to_company_at ? 'success' : 'neutral'"
              :icon="Mail"
              :title="t('schoolPlacement.proposals.detail.companyStepTitle')"
            >
              {{ proposal.sent_to_company_at
                ? t('schoolPlacement.proposals.detail.sentToCompanyAt', { date: formatDateTime(proposal.sent_to_company_at) })
                : t('schoolPlacement.proposals.detail.notSentToCompany') }}
            </DetailCallout>
            <DetailCallout v-if="canSendToCompany" variant="info">
              {{ t('schoolPlacement.proposals.detail.sendToCompanyHint') }}
            </DetailCallout>
          </div>
        </DetailSection>

        <DetailSection
          :title="t('schoolPlacement.proposals.detail.studentsTitle')"
          :description="t('schoolPlacement.proposals.detail.sections.studentsDescription')"
          :icon="Users"
          :padded="false"
        >
          <BaseTable :columns="columns" :data="proposal.application_students" :is-loading="false" flush />
        </DetailSection>
      </DetailLayout>
    </template>

    <DetailEmptyState
      v-else
      :icon="FileText"
      :title="t('schoolPlacement.proposals.detail.notFoundTitle')"
      :description="t('schoolPlacement.proposals.detail.notFoundDescription')"
    />

    <ProposalDispositionDialog v-model:open="dialogOpen" :decision="dialogDecision" :entry="dialogEntry" />
    <ProposalReviewDialog v-model:open="reviewOpen" :proposal-id="proposalId" :current-number="proposal?.proposal_number ?? null" />
  </DetailPage>
</template>
