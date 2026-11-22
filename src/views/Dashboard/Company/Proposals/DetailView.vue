<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import FileAttachmentLink from '@/components/shared/FileAttachmentLink.vue';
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
import ProposalRespondForm from './_components/ProposalRespondForm.vue';
import { useCompanyProposalDetailQuery } from '@/hooks/Company/Proposals/proposal.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { formatDate, formatDateTime } from '@/lib/date';
import { CalendarRange, FileText, Paperclip, Send, UserCheck, Users } from '@lucide/vue';
import { PROPOSAL_DISPOSITION_VARIANTS, PROPOSAL_STATUS_VARIANTS } from '@/types/School/PlacementProposals/placementProposal';

const route = useRoute();
const { t } = useI18n();
const authStore = useAuthStore();

const proposalId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useCompanyProposalDetailQuery(proposalId);
const proposal = computed(() => data.value?.data ?? null);

const canRespond = computed(() => authStore.hasPermission('company-proposals:update'));
const isOpenForAnswer = computed(() => proposal.value?.status === 'Received');

const sentAtText = computed(() => {
  const p = proposal.value;
  if (!p) return '-';
  return p.sent_to_company_at ? formatDateTime(p.sent_to_company_at) : formatDate(p.created_at);
});
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('companyPortal.proposals.detail.title')"
      :subtitle="t('companyPortal.proposals.detail.subtitle')"
      back-url="/dashboard/company/proposals"
      :icon="FileText"
    />

    <DetailLoading v-if="isLoading" :sections="3" />

    <template v-else-if="proposal">
      <DetailHero
        :title="proposal.school?.name || '-'"
        :subtitle="proposal.proposal_number || t('companyPortal.proposals.noNumber')"
        :icon="FileText"
      >
        <template #badges>
          <Badge :variant="PROPOSAL_STATUS_VARIANTS[proposal.status]">{{ t(`companyPortal.proposals.status.${proposal.status}`) }}</Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('companyPortal.proposals.detail.period')" :value="proposal.internship_period?.name" :icon="CalendarRange" />
          <DetailMetaItem :label="t('companyPortal.proposals.detail.sentAt')" :value="sentAtText" :icon="Send" />
          <DetailMetaItem
            :label="t('companyPortal.proposals.columns.students')"
            :value="t('companyPortal.proposals.studentsTotal', { count: proposal.application_students.length })"
            :icon="Users"
          />
          <DetailMetaItem :label="t('companyPortal.proposals.detail.proposedBy')" :value="proposal.proposer?.full_name" :icon="UserCheck" />
        </template>
      </DetailHero>

      <DetailLayout>
        <DetailSection
          :title="t('companyPortal.proposals.detail.sections.info')"
          :description="t('companyPortal.proposals.detail.sections.infoDescription')"
          :icon="FileText"
        >
          <DetailFieldGrid>
            <DetailField :label="t('companyPortal.proposals.detail.proposalNumber')" :value="proposal.proposal_number || t('companyPortal.proposals.noNumber')" />
            <DetailField :label="t('companyPortal.proposals.detail.period')" :value="proposal.internship_period?.name" />
            <DetailField :label="t('companyPortal.proposals.detail.sentAt')" :value="sentAtText" />
            <DetailField :label="t('companyPortal.proposals.detail.proposedBy')" :value="proposal.proposer?.full_name" />
            <DetailField :label="t('companyPortal.proposals.detail.major')" :value="proposal.major?.name" />
            <DetailField :label="t('companyPortal.proposals.detail.branch')" :value="proposal.company_branch?.name" />
          </DetailFieldGrid>

          <DetailCallout v-if="proposal.notes" class="mt-6" :title="t('companyPortal.proposals.detail.notes')">
            {{ proposal.notes }}
          </DetailCallout>
        </DetailSection>

        <DetailSection
          :title="t('companyPortal.proposals.detail.studentsTitle')"
          :description="t('companyPortal.proposals.detail.sections.studentsDescription')"
          :icon="Users"
          :padded="false"
        >
          <div class="relative overflow-hidden bg-white">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead class="text-center">{{ t('companyPortal.proposals.columns.no') }}</TableHead>
                  <TableHead>{{ t('companyPortal.proposals.detail.columns.student') }}</TableHead>
                  <TableHead>{{ t('companyPortal.proposals.detail.columns.class') }}</TableHead>
                  <TableHead>{{ t('companyPortal.proposals.detail.columns.companyAnswer') }}</TableHead>
                  <TableHead>{{ t('companyPortal.proposals.detail.columns.schoolDecision') }}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <template v-if="proposal.application_students.length">
                  <TableRow v-for="(entry, idx) in proposal.application_students" :key="entry.id">
                    <TableCell class="text-center">{{ idx + 1 }}</TableCell>
                    <TableCell>
                      <div class="flex flex-col">
                        <span class="font-bold text-navy-internity">{{ entry.student?.full_name || '-' }}</span>
                        <span class="text-xs text-slate-500">{{ entry.student?.student_number || '-' }}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span class="text-sm text-slate-600">{{ entry.student?.class?.name || '-' }}</span>
                    </TableCell>
                    <TableCell>
                      <span v-if="!entry.company_response_status" class="text-sm text-slate-500">
                        {{ t(entry.answer_source === 'school' ? 'companyPortal.proposals.detail.answerSource.school' : 'companyPortal.proposals.detail.companyAnswerNone') }}
                      </span>
                      <div v-else class="flex flex-col items-start gap-1">
                        <Badge :variant="PROPOSAL_DISPOSITION_VARIANTS[entry.company_response_status]">
                          {{ t(`companyPortal.proposals.detail.decision.${entry.company_response_status}`) }}
                        </Badge>
                        <span v-if="entry.company_response_notes" class="text-xs text-slate-500">{{ entry.company_response_notes }}</span>
                        <span v-if="entry.company_responded_at" class="text-xs text-slate-400">{{ formatDateTime(entry.company_responded_at) }}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge :variant="PROPOSAL_DISPOSITION_VARIANTS[entry.disposition_status]">
                        {{ t(`companyPortal.proposals.detail.schoolDecision.${entry.disposition_status}`) }}
                      </Badge>
                    </TableCell>
                  </TableRow>
                </template>
                <TableEmpty v-else />
              </TableBody>
            </Table>
          </div>
        </DetailSection>

        <ProposalRespondForm v-if="canRespond && isOpenForAnswer" :proposal="proposal" />
        <DetailCallout v-else-if="canRespond" variant="info">
          {{ t('companyPortal.proposals.respond.notOpen') }}
        </DetailCallout>

        <template #aside>
          <DetailSection
            :title="t('companyPortal.proposals.detail.sections.documents')"
            :description="t('companyPortal.proposals.detail.sections.documentsDescription')"
            :icon="Paperclip"
          >
            <DetailFieldGrid :columns="1">
              <DetailField :label="t('companyPortal.proposals.detail.applicationLetter')">
                <FileAttachmentLink
                  v-if="proposal.application_file?.file_path"
                  :file="proposal.application_file"
                  :label="proposal.application_file.file_name || t('companyPortal.proposals.detail.openLetter')"
                />
                <span v-else class="font-normal text-slate-500">{{ t('companyPortal.proposals.detail.noLetter') }}</span>
              </DetailField>
              <DetailField :label="t('companyPortal.proposals.detail.replyLetter')">
                <FileAttachmentLink
                  v-if="proposal.reply_letter_file?.file_path"
                  :file="proposal.reply_letter_file"
                  :label="proposal.reply_letter_file.file_name || t('companyPortal.proposals.detail.openReplyLetter')"
                />
                <span v-else class="font-normal text-slate-500">
                  {{ proposal.reply_letter_status ? t(`companyPortal.proposals.detail.replyLetterStatus.${proposal.reply_letter_status}`) : t('companyPortal.proposals.detail.noReplyLetter') }}
                </span>
              </DetailField>
            </DetailFieldGrid>
          </DetailSection>
        </template>
      </DetailLayout>
    </template>

    <DetailEmptyState
      v-else
      :icon="FileText"
      :title="t('companyPortal.proposals.detail.notFoundTitle')"
      :description="t('companyPortal.proposals.detail.notFoundDescription')"
    />
  </DetailPage>
</template>
