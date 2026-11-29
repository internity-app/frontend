<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';
import { confirmThen } from '@/lib/confirm';
import { toast } from '@/lib/toast';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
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
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import FileAttachmentLink from '@/components/shared/FileAttachmentLink.vue';
import { Badge } from '@/components/ui/badge';
import ProposalDispositionDialog from './_components/ProposalDispositionDialog.vue';
import ProposalReviewDialog from './_components/ProposalReviewDialog.vue';
import { usePlacementProposalDetailQuery } from '@/hooks/School/PlacementProposals/placementProposal.queries';
import {
  useSendProposalToCompanyMutation,
  useUploadProposalLetterMutation,
  useUploadProposalReplyLetterMutation,
} from '@/hooks/School/PlacementProposals/placementProposal.mutations';
import { useAuthStore } from '@/lib/stores/auth';
import { formatDate, formatDateTime } from '@/lib/date';
import { formatFileSize } from '@/lib/file';
import { Building2, CalendarRange, Check, ClipboardCheck, FileText, Loader2, Mail, Paperclip, RefreshCw, UploadCloud, UserRound, Users, X } from '@lucide/vue';
import { PROPOSAL_DISPOSITION_VARIANTS, PROPOSAL_STATUS_VARIANTS } from '@/types/School/PlacementProposals/placementProposal';
import type { ProposalDecision, ProposalStudent } from '@/types/School/PlacementProposals/placementProposal';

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
const canManageLetters = computed(() => authStore.hasPermission('placements:update') || authStore.hasPermission('placements:create'));
const isReceivedOrProcessed = computed(() => proposal.value?.status === 'Received' || proposal.value?.status === 'Processed');
const canUploadLetter = computed(() => canManageLetters.value && (proposal.value?.status === 'Submitted' || isReceivedOrProcessed.value));
const canSendToCompany = computed(() => canManageLetters.value && proposal.value?.status === 'Received' && !!proposal.value?.company?.email);
const canUploadReplyLetter = computed(() => canManageLetters.value && isReceivedOrProcessed.value);
const showCompanyStep = computed(() => isReceivedOrProcessed.value || !!proposal.value?.sent_to_company_at);

const reviewOpen = ref(false);

const { mutate: uploadLetter, isPending: isUploading } = useUploadProposalLetterMutation();
const { mutate: sendToCompany, isPending: isSending } = useSendProposalToCompanyMutation();

const handleSendToCompany = () => {
  const id = proposalId.value;
  const email = proposal.value?.company?.email;
  if (!id || !email) return;
  confirmThen({
    title: t('ui.confirm.title'),
    message: t('schoolPlacement.proposals.detail.sendToCompanyConfirm', { email }),
    confirmText: proposal.value?.sent_to_company_at ? t('schoolPlacement.proposals.detail.resendToCompany') : t('schoolPlacement.proposals.detail.sendToCompany'),
    variant: 'navy',
  }, () => sendToCompany(id));
};
const { mutate: uploadReplyLetter, isPending: isUploadingReply } = useUploadProposalReplyLetterMutation();
const letterInput = useTemplateRef<HTMLInputElement>('letterInput');
const replyInput = useTemplateRef<HTMLInputElement>('replyInput');
const letterFile = ref<File | null>(null);
const replyLetterFile = ref<File | null>(null);

const hasApplicationFile = computed(() => Boolean(proposal.value?.application_file?.file_path));
const hasReplyLetterFile = computed(() => Boolean(proposal.value?.reply_letter_file?.file_path));

const isValidLetter = (file: File): boolean => {
  if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) {
    toast.error(t('schoolPlacement.proposals.detail.letterInvalidFormat'));
    return false;
  }
  if (file.size > MAX_LETTER_SIZE) {
    toast.error(t('schoolPlacement.proposals.detail.letterTooLarge'));
    return false;
  }
  return true;
};

const onLetterInputChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const picked = input.files?.[0] ?? null;
  letterFile.value = picked && isValidLetter(picked) ? picked : null;
  input.value = '';
};

const onReplyInputChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const picked = input.files?.[0] ?? null;
  replyLetterFile.value = picked && isValidLetter(picked) ? picked : null;
  input.value = '';
};

const submitReplyLetter = () => {
  const file = replyLetterFile.value;
  const id = proposalId.value;
  if (!file || !id) return;
  const runUpload = () => uploadReplyLetter({ id, file }, { onSuccess: () => { replyLetterFile.value = null; } });
  if (hasReplyLetterFile.value) {
    confirmThen({
      title: t('ui.confirm.title'),
      message: t('schoolPlacement.proposals.detail.replaceReplyConfirm', { name: file.name }),
      confirmText: t('schoolPlacement.proposals.detail.replaceReplyLetter'),
      variant: 'navy',
    }, runUpload);
    return;
  }
  runUpload();
};

const submitLetter = () => {
  const file = letterFile.value;
  const id = proposalId.value;
  if (!file || !id) return;
  const runUpload = () => uploadLetter({ id, file }, { onSuccess: () => { letterFile.value = null; } });
  if (hasApplicationFile.value) {
    confirmThen({
      title: t('ui.confirm.title'),
      message: t('schoolPlacement.proposals.detail.replaceLetterConfirm', { name: file.name }),
      confirmText: t('schoolPlacement.proposals.detail.replaceLetter'),
      variant: 'navy',
    }, runUpload);
    return;
  }
  runUpload();
};

const dialogOpen = ref(false);
const dialogDecision = ref<ProposalDecision>('Accepted');
const dialogEntry = ref<ProposalStudent | null>(null);

const openDisposition = (entry: ProposalStudent, decision: ProposalDecision) => {
  dialogEntry.value = entry;
  dialogDecision.value = decision;
  dialogOpen.value = true;
};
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
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div class="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <input
                v-if="canUploadLetter"
                ref="letterInput"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                class="hidden"
                :disabled="isUploading"
                @change="onLetterInputChange"
              />
              <div class="flex items-start justify-between gap-3">
                <div class="flex min-w-0 items-start gap-3">
                  <div class="flex size-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-teal-internity">
                    <FileText class="size-4" />
                  </div>
                  <div class="min-w-0 space-y-1">
                    <p class="text-sm font-bold text-navy-internity">{{ t('schoolPlacement.proposals.detail.letterTitle') }}</p>
                    <div v-if="hasApplicationFile && proposal.application_file" class="flex flex-wrap items-center gap-2 text-xs">
                      <FileAttachmentLink
                        :file="proposal.application_file"
                        :label="proposal.application_file.file_name || t('schoolPlacement.proposals.detail.openLetter')"
                      />
                      <span v-if="proposal.application_file.file_size" class="text-slate-400">
                        ({{ formatFileSize(proposal.application_file.file_size) }})
                      </span>
                    </div>
                    <p v-else class="text-xs text-slate-500">
                      {{ proposal.application_file?.file_name || t('schoolPlacement.proposals.detail.noLetter') }}
                    </p>
                  </div>
                </div>
                <div class="flex shrink-0 items-center gap-2">
                  <Badge v-if="hasApplicationFile" variant="success">
                    {{ t('schoolPlacement.proposals.detail.fileAttached') }}
                  </Badge>
                  <Button
                    v-if="hasApplicationFile && canUploadLetter && !letterFile"
                    type="button"
                    variant="outline"
                    size="xs"
                    :disabled="isUploading"
                    @click="letterInput?.click()"
                  >
                    <RefreshCw class="size-3" />
                    {{ t('schoolPlacement.proposals.detail.changeFile') }}
                  </Button>
                </div>
              </div>

              <div v-if="canUploadLetter && (!hasApplicationFile || letterFile)" class="border-t border-slate-200/80 pt-3">
                <div
                  v-if="letterFile"
                  class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                >
                  <div class="flex min-w-0 flex-1 items-center gap-2">
                    <FileText class="size-4 shrink-0 text-teal-internity" />
                    <span class="truncate text-xs font-medium text-slate-700" :title="letterFile.name">{{ letterFile.name }}</span>
                    <span class="shrink-0 text-xs text-slate-400">({{ formatFileSize(letterFile.size) }})</span>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <Button type="button" variant="navy" size="sm" :disabled="isUploading" @click="submitLetter">
                      <Loader2 v-if="isUploading" class="size-3.5 animate-spin" />
                      <UploadCloud v-else class="size-3.5" />
                      {{ t(hasApplicationFile ? 'schoolPlacement.proposals.detail.replaceAction' : 'schoolPlacement.proposals.detail.uploadAction') }}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      :disabled="isUploading"
                      :title="t('ui.file.remove')"
                      @click="letterFile = null"
                    >
                      <X class="size-4 text-slate-500" />
                    </Button>
                  </div>
                </div>
                <div v-else class="flex flex-wrap items-center justify-between gap-2">
                  <span class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.detail.uploadHint') }}</span>
                  <Button type="button" variant="outline" size="sm" :disabled="isUploading" @click="letterInput?.click()">
                    <UploadCloud class="size-4" />
                    {{ t('schoolPlacement.proposals.detail.uploadLetter') }}
                  </Button>
                </div>
              </div>
            </div>

            <div class="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <input
                v-if="showCompanyStep && canUploadReplyLetter"
                ref="replyInput"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                class="hidden"
                :disabled="isUploadingReply"
                @change="onReplyInputChange"
              />
              <div class="flex items-start justify-between gap-3">
                <div class="flex min-w-0 items-start gap-3">
                  <div class="flex size-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-teal-internity">
                    <Paperclip class="size-4" />
                  </div>
                  <div class="min-w-0 space-y-1">
                    <p class="text-sm font-bold text-navy-internity">{{ t('schoolPlacement.proposals.detail.replyLetterTitle') }}</p>
                    <div v-if="hasReplyLetterFile && proposal.reply_letter_file" class="flex flex-wrap items-center gap-2 text-xs">
                      <FileAttachmentLink
                        :file="proposal.reply_letter_file"
                        :label="proposal.reply_letter_file.file_name || t('schoolPlacement.proposals.detail.openReplyLetter')"
                      />
                      <span v-if="proposal.reply_letter_file.file_size" class="text-slate-400">
                        ({{ formatFileSize(proposal.reply_letter_file.file_size) }})
                      </span>
                    </div>
                    <p v-else class="text-xs text-slate-500">
                      {{ showCompanyStep ? t('schoolPlacement.proposals.detail.noReplyLetter') : t('schoolPlacement.proposals.detail.replyLetterAwaitingReceive') }}
                    </p>
                  </div>
                </div>
                <div class="flex shrink-0 items-center gap-2">
                  <Badge
                    v-if="proposal.reply_letter_status"
                    :variant="proposal.reply_letter_status === 'attached' ? 'success' : 'warning'"
                  >
                    {{ t(`schoolPlacement.proposals.detail.replyLetterStatus.${proposal.reply_letter_status}`) }}
                  </Badge>
                  <Button
                    v-if="hasReplyLetterFile && showCompanyStep && canUploadReplyLetter && !replyLetterFile"
                    type="button"
                    variant="outline"
                    size="xs"
                    :disabled="isUploadingReply"
                    @click="replyInput?.click()"
                  >
                    <RefreshCw class="size-3" />
                    {{ t('schoolPlacement.proposals.detail.changeFile') }}
                  </Button>
                </div>
              </div>

              <div v-if="showCompanyStep && canUploadReplyLetter && (!hasReplyLetterFile || replyLetterFile)" class="border-t border-slate-200/80 pt-3">
                <div
                  v-if="replyLetterFile"
                  class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                >
                  <div class="flex min-w-0 flex-1 items-center gap-2">
                    <FileText class="size-4 shrink-0 text-teal-internity" />
                    <span class="truncate text-xs font-medium text-slate-700" :title="replyLetterFile.name">{{ replyLetterFile.name }}</span>
                    <span class="shrink-0 text-xs text-slate-400">({{ formatFileSize(replyLetterFile.size) }})</span>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <Button type="button" variant="navy" size="sm" :disabled="isUploadingReply" @click="submitReplyLetter">
                      <Loader2 v-if="isUploadingReply" class="size-3.5 animate-spin" />
                      <UploadCloud v-else class="size-3.5" />
                      {{ t(hasReplyLetterFile ? 'schoolPlacement.proposals.detail.replaceAction' : 'schoolPlacement.proposals.detail.uploadAction') }}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      :disabled="isUploadingReply"
                      :title="t('ui.file.remove')"
                      @click="replyLetterFile = null"
                    >
                      <X class="size-4 text-slate-500" />
                    </Button>
                  </div>
                </div>
                <div v-else class="flex flex-wrap items-center justify-between gap-2">
                  <span class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.detail.uploadHint') }}</span>
                  <Button type="button" variant="outline" size="sm" :disabled="isUploadingReply" @click="replyInput?.click()">
                    <UploadCloud class="size-4" />
                    {{ t('schoolPlacement.proposals.detail.uploadReplyLetter') }}
                  </Button>
                </div>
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
            <Button variant="navy" size="sm" :disabled="isSending" @click="handleSendToCompany">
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
          <div class="relative overflow-hidden bg-white">
            <Table :loading="false">
              <TableHeader>
                <TableRow>
                  <TableHead class="text-center">{{ t('schoolPlacement.proposals.columns.no') }}</TableHead>
                  <TableHead>{{ t('schoolPlacement.proposals.detail.columns.student') }}</TableHead>
                  <TableHead>{{ t('schoolPlacement.proposals.detail.columns.class') }}</TableHead>
                  <TableHead>{{ t('schoolPlacement.proposals.detail.columns.disposition') }}</TableHead>
                  <TableHead>{{ t('schoolPlacement.proposals.detail.columns.companyAnswer') }}</TableHead>
                  <TableHead>{{ t('schoolPlacement.proposals.columns.actions') }}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <template v-if="proposal.application_students.length">
                  <TableRow v-for="(row, idx) in proposal.application_students" :key="row.id">
                    <TableCell class="text-center">{{ idx + 1 }}</TableCell>
                    <TableCell>
                      <div class="flex flex-col">
                        <span class="font-bold text-navy-internity">{{ row.student?.full_name || '-' }}</span>
                        <span class="text-xs text-slate-500">{{ row.student?.student_number || '-' }}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span class="text-sm text-slate-600">{{ row.student?.class?.name || '-' }}</span>
                    </TableCell>
                    <TableCell>
                      <div class="flex flex-col items-start gap-1">
                        <Badge :variant="PROPOSAL_DISPOSITION_VARIANTS[row.disposition_status]">
                          {{ t(`schoolPlacement.proposals.disposition.status.${row.disposition_status}`) }}
                        </Badge>
                        <span v-if="row.disposition_notes" class="text-xs text-slate-500">{{ row.disposition_notes }}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span v-if="!row.company_response_status" class="text-xs text-slate-500">
                        {{ row.answer_source === 'school'
                          ? t('schoolPlacement.proposals.detail.answerSource.school')
                          : t('schoolPlacement.proposals.detail.companyAnswerNone') }}
                      </span>
                      <div v-else class="flex flex-col items-start gap-1">
                        <Badge :variant="PROPOSAL_DISPOSITION_VARIANTS[row.company_response_status]">
                          {{ t(`schoolPlacement.proposals.disposition.status.${row.company_response_status}`) }}
                        </Badge>
                        <span v-if="row.company_response_notes" class="text-xs text-slate-500">{{ row.company_response_notes }}</span>
                        <span v-if="row.company_responded_at" class="text-xs text-slate-400">{{ formatDateTime(row.company_responded_at) }}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div v-if="row.disposition_status === 'Pending' && canUpdate" class="flex gap-2">
                        <Button variant="teal" size="sm" @click="openDisposition(row, 'Accepted')">
                          <Check class="w-4 h-4" />
                          {{ t('schoolPlacement.proposals.detail.accept') }}
                        </Button>
                        <Button variant="destructive" size="sm" @click="openDisposition(row, 'Rejected')">
                          <X class="w-4 h-4" />
                          {{ t('schoolPlacement.proposals.detail.reject') }}
                        </Button>
                      </div>
                      <Button
                        v-else-if="row.disposition_status !== 'Pending' && row.internship_placement_id"
                        variant="outline"
                        size="sm"
                        @click="router.push({ name: 'school.placements.detail', params: { id: Number(row.internship_placement_id) } })"
                      >
                        {{ t('schoolPlacement.proposals.detail.viewPlacement') }}
                      </Button>
                    </TableCell>
                  </TableRow>
                </template>
                <TableEmpty v-else />
              </TableBody>
            </Table>
          </div>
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
