<script setup lang="ts">
import { computed, h, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import ProposalDispositionDialog from './_components/ProposalDispositionDialog.vue';
import ProposalReviewDialog from './_components/ProposalReviewDialog.vue';
import { usePlacementProposalDetailQuery } from '@/hooks/School/PlacementProposals/placementProposal.queries';
import { useUploadProposalLetterMutation } from '@/hooks/School/PlacementProposals/placementProposal.mutations';
import { useAuthStore } from '@/stores/auth';
import { formatDate } from '@/lib/date';
import { resolveStorageUrl } from '@/lib/file';
import { Check, ClipboardCheck, FileText, Loader2, Paperclip, UploadCloud, X } from 'lucide-vue-next';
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

const reviewOpen = ref(false);

const { mutate: uploadLetter, isPending: isUploading } = useUploadProposalLetterMutation();
const letterInput = ref<HTMLInputElement | null>(null);
const letterError = ref<string | null>(null);

const onLetterPicked = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  target.value = '';
  if (!file || !proposalId.value) return;
  if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) {
    letterError.value = t('schoolPlacement.proposals.detail.letterInvalidFormat');
    return;
  }
  if (file.size > MAX_LETTER_SIZE) {
    letterError.value = t('schoolPlacement.proposals.detail.letterTooLarge');
    return;
  }
  letterError.value = null;
  uploadLetter({ id: proposalId.value, file });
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
            <Paperclip class="w-4 h-4" />
            <a v-if="proposal.application_file?.file_path" :href="resolveStorageUrl(proposal.application_file.file_path)" target="_blank" rel="noopener" class="underline text-teal-700">
              {{ proposal.application_file.file_name || t('schoolPlacement.proposals.detail.openLetter') }}
            </a>
            <template v-else>{{ proposal.application_file?.file_name || t('schoolPlacement.proposals.detail.noLetter') }}</template>
          </p>
          <template v-if="canUploadLetter">
            <input ref="letterInput" type="file" accept=".pdf,.jpg,.jpeg,.png" class="hidden" @change="onLetterPicked" />
            <Button variant="outline" size="sm" :disabled="isUploading" @click="letterInput?.click()">
              <Loader2 v-if="isUploading" class="w-4 h-4 animate-spin" />
              <UploadCloud v-else class="w-4 h-4" />
              {{ proposal.application_file ? t('schoolPlacement.proposals.detail.replaceLetter') : t('schoolPlacement.proposals.detail.uploadLetter') }}
            </Button>
          </template>
          <p v-if="letterError" class="w-full text-sm text-destructive">{{ letterError }}</p>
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
