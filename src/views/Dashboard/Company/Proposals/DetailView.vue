<script setup lang="ts">
import { computed, h } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Badge } from '@/components/ui/badge';
import FileAttachmentLink from '@/components/ui/FileAttachmentLink.vue';
import ProposalRespondForm from './_components/ProposalRespondForm.vue';
import { useCompanyProposalDetailQuery } from '@/hooks/Company/Proposals/proposal.queries';
import { useAuthStore } from '@/stores/auth';
import { formatDate, formatDateTime } from '@/lib/date';
import { FileText, Loader2, Paperclip } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import { PROPOSAL_DISPOSITION_VARIANTS, PROPOSAL_STATUS_VARIANTS } from '@/types/School/PlacementProposals/placementProposal';
import type { ProposalStudent } from '@/types/School/PlacementProposals/placementProposal';

const route = useRoute();
const { t } = useI18n();
const authStore = useAuthStore();

const proposalId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useCompanyProposalDetailQuery(proposalId);
const proposal = computed(() => data.value?.data ?? null);

const canRespond = computed(() => authStore.hasPermission('company-proposals:update'));
const isOpenForAnswer = computed(() => proposal.value?.status === 'Received');

const columns = computed<ColumnDef<ProposalStudent>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyPortal.proposals.columns.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    id: 'student',
    header: t('companyPortal.proposals.detail.columns.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student?.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.student?.student_number || '-'),
    ]),
  },
  {
    id: 'class',
    header: t('companyPortal.proposals.detail.columns.class'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, row.original.student?.class?.name || '-'),
  },
  {
    id: 'companyAnswer',
    header: t('companyPortal.proposals.detail.columns.companyAnswer'),
    cell: ({ row }) => {
      const entry = row.original;
      if (!entry.company_response_status) {
        return h('span', { class: 'text-sm text-slate-500' }, t(entry.answer_source === 'school'
          ? 'companyPortal.proposals.detail.answerSource.school'
          : 'companyPortal.proposals.detail.companyAnswerNone'));
      }
      return h('div', { class: 'flex flex-col items-start gap-1' }, [
        h(Badge, { variant: PROPOSAL_DISPOSITION_VARIANTS[entry.company_response_status] }, () => t(`companyPortal.proposals.detail.decision.${entry.company_response_status}`)),
        entry.company_response_notes ? h('span', { class: 'text-xs text-slate-500' }, entry.company_response_notes) : null,
        entry.company_responded_at ? h('span', { class: 'text-xs text-slate-400' }, formatDateTime(entry.company_responded_at)) : null,
      ]);
    },
  },
  {
    id: 'schoolDecision',
    header: t('companyPortal.proposals.detail.columns.schoolDecision'),
    cell: ({ row }) => h(Badge, { variant: PROPOSAL_DISPOSITION_VARIANTS[row.original.disposition_status] }, () => t(`companyPortal.proposals.detail.schoolDecision.${row.original.disposition_status}`)),
  },
]);
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="proposal?.proposal_number || t('companyPortal.proposals.detail.title')"
      :subtitle="t('companyPortal.proposals.detail.subtitle')"
      backUrl="/dashboard/company/proposals"
      :icon="FileText"
    />

    <div v-if="isLoading || !proposal" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <template v-else>
      <section class="bg-white rounded-md border shadow-sm p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-bold text-navy-internity">{{ proposal.school?.name || '-' }}</h2>
          <Badge :variant="PROPOSAL_STATUS_VARIANTS[proposal.status]">{{ t(`companyPortal.proposals.status.${proposal.status}`) }}</Badge>
        </div>

        <dl class="grid grid-cols-1 gap-4 text-sm md:grid-cols-3">
          <div>
            <dt class="text-xs text-slate-500">{{ t('companyPortal.proposals.detail.proposalNumber') }}</dt>
            <dd class="font-semibold text-navy-internity">{{ proposal.proposal_number || t('companyPortal.proposals.noNumber') }}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-500">{{ t('companyPortal.proposals.detail.period') }}</dt>
            <dd class="font-semibold text-navy-internity">{{ proposal.internship_period?.name || '-' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-500">{{ t('companyPortal.proposals.detail.sentAt') }}</dt>
            <dd class="font-semibold text-navy-internity">{{ proposal.sent_to_company_at ? formatDateTime(proposal.sent_to_company_at) : formatDate(proposal.created_at) }}</dd>
          </div>
          <div v-if="proposal.major">
            <dt class="text-xs text-slate-500">{{ t('companyPortal.proposals.detail.major') }}</dt>
            <dd class="font-semibold text-navy-internity">{{ proposal.major.name }}</dd>
          </div>
          <div v-if="proposal.company_branch">
            <dt class="text-xs text-slate-500">{{ t('companyPortal.proposals.detail.branch') }}</dt>
            <dd class="font-semibold text-navy-internity">{{ proposal.company_branch.name }}</dd>
          </div>
          <div v-if="proposal.proposer?.full_name">
            <dt class="text-xs text-slate-500">{{ t('companyPortal.proposals.detail.proposedBy') }}</dt>
            <dd class="font-semibold text-navy-internity">{{ proposal.proposer.full_name }}</dd>
          </div>
          <div v-if="proposal.notes" class="md:col-span-3">
            <dt class="text-xs text-slate-500">{{ t('companyPortal.proposals.detail.notes') }}</dt>
            <dd class="text-slate-700">{{ proposal.notes }}</dd>
          </div>
        </dl>

        <div class="grid grid-cols-1 gap-3 border-t pt-4 text-sm text-slate-600 md:grid-cols-2">
          <div class="space-y-1">
            <p class="text-xs text-slate-500">{{ t('companyPortal.proposals.detail.applicationLetter') }}</p>
            <p class="flex items-center gap-2">
              <FileAttachmentLink
                v-if="proposal.application_file?.file_path"
                :file="proposal.application_file"
                :label="proposal.application_file.file_name || t('companyPortal.proposals.detail.openLetter')"
              />
              <template v-else>
                <Paperclip class="w-4 h-4" />
                {{ t('companyPortal.proposals.detail.noLetter') }}
              </template>
            </p>
          </div>
          <div class="space-y-1">
            <p class="text-xs text-slate-500">{{ t('companyPortal.proposals.detail.replyLetter') }}</p>
            <p class="flex items-center gap-2">
              <FileAttachmentLink
                v-if="proposal.reply_letter_file?.file_path"
                :file="proposal.reply_letter_file"
                :label="proposal.reply_letter_file.file_name || t('companyPortal.proposals.detail.openReplyLetter')"
              />
              <template v-else>
                <Paperclip class="w-4 h-4" />
                {{ proposal.reply_letter_status ? t(`companyPortal.proposals.detail.replyLetterStatus.${proposal.reply_letter_status}`) : t('companyPortal.proposals.detail.noReplyLetter') }}
              </template>
            </p>
          </div>
        </div>
      </section>

      <section class="space-y-3">
        <h2 class="text-lg font-bold text-navy-internity">{{ t('companyPortal.proposals.detail.studentsTitle') }}</h2>
        <BaseTable :columns="columns" :data="proposal.application_students" :is-loading="false" />
      </section>

      <ProposalRespondForm v-if="canRespond && isOpenForAnswer" :proposal="proposal" />
      <p v-else-if="canRespond" class="rounded-md border bg-white p-4 text-sm text-slate-600 shadow-sm">
        {{ t('companyPortal.proposals.respond.notOpen') }}
      </p>
    </template>
  </div>
</template>
