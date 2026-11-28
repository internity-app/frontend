<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useCompanyProposalsQuery } from '@/hooks/Company/Proposals/proposal.queries';
import { PROPOSAL_STATUS_VARIANTS } from '@/types/School/PlacementProposals/placementProposal';
import { FileText, Eye } from '@lucide/vue';
import type { ProposalStatus, ProposalStudent } from '@/types/School/PlacementProposals/placementProposal';
import { COMPANY_PROPOSAL_STATUS_OPTIONS } from '@/types/Company/Proposals/proposal';
import type { CompanyProposal, CompanyProposalFilters } from '@/types/Company/Proposals/proposal';

const { t } = useI18n();
const router = useRouter();

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const periodId = ref<number | null>(null);
const status = ref<ProposalStatus | null>(null);

watch([periodId, status], resetPage);

const queryFilters = computed<CompanyProposalFilters>(() => {
  const f: CompanyProposalFilters = { page: pageIndex.value, per_page: perPage.value };
  if (periodId.value) f.internship_period_id = periodId.value;
  if (status.value) f.status = status.value;
  return f;
});

const { data, isLoading } = useCompanyProposalsQuery(queryFilters);
const items = computed<CompanyProposal[]>(() => data.value?.data?.data ?? []);

const periodOptionFilters = ref<CompanyProposalFilters>({ per_page: 100 });
const { data: periodSource } = useCompanyProposalsQuery(periodOptionFilters);
const periodOptions = computed(() => {
  const unique = new Map<number, string>();
  (periodSource.value?.data?.data ?? []).forEach((proposal) => {
    if (proposal.internship_period) unique.set(proposal.internship_period.id, proposal.internship_period.name);
  });
  return Array.from(unique, ([id, name]) => ({ id, name }));
});

const hasActiveFilters = computed(() => periodId.value !== null || status.value !== null);

const handleResetFilters = () => {
  periodId.value = null;
  status.value = null;
  resetPage();
};

const statusLabel = (value: ProposalStatus) => t(`companyPortal.proposals.status.${value}`);
const isAnswered = (student: ProposalStudent) => student.company_response_status !== null || student.disposition_status !== 'Pending';
const countUnanswered = (list: ProposalStudent[]) => list.filter((s) => !isAnswered(s)).length;
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyPortal.proposals.index.title')"
      :subtitle="t('companyPortal.proposals.index.subtitle')"
      :icon="FileText"
    />

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Select
            :model-value="periodId ? String(periodId) : 'all'"
            @update:model-value="(v) => periodId = v === 'all' ? null : Number(v)"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('companyPortal.proposals.index.periodPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('companyPortal.proposals.index.allPeriods') }}</SelectItem>
              <SelectItem v-for="period in periodOptions" :key="period.id" :value="String(period.id)">{{ period.name }}</SelectItem>
            </SelectContent>
          </Select>

          <Select
            :model-value="status ?? 'all'"
            @update:model-value="(v) => status = v === 'all' ? null : (String(v) as ProposalStatus)"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('companyPortal.proposals.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('companyPortal.proposals.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="option in COMPANY_PROPOSAL_STATUS_OPTIONS" :key="option" :value="option">{{ statusLabel(option) }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('companyPortal.proposals.columns.no') }}</TableHead>
              <TableHead>{{ t('companyPortal.proposals.columns.proposal') }}</TableHead>
              <TableHead>{{ t('companyPortal.proposals.columns.school') }}</TableHead>
              <TableHead>{{ t('companyPortal.proposals.columns.period') }}</TableHead>
              <TableHead>{{ t('companyPortal.proposals.columns.students') }}</TableHead>
              <TableHead>{{ t('companyPortal.proposals.columns.status') }}</TableHead>
              <TableHead>{{ t('companyPortal.proposals.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.proposal_number || t('companyPortal.proposals.noNumber') }}</span>
                    <span class="text-xs text-slate-500">{{ formatDate(row.sent_to_company_at ?? row.created_at) }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm font-semibold text-navy-internity">{{ row.school?.name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-xs text-slate-600">{{ row.internship_period?.name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm text-slate-700">{{ t('companyPortal.proposals.studentsTotal', { count: row.application_students.length }) }}</span>
                    <span class="text-xs text-slate-500">{{ t('companyPortal.proposals.studentsUnanswered', { count: countUnanswered(row.application_students) }) }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="PROPOSAL_STATUS_VARIANTS[row.status]">{{ statusLabel(row.status) }}</Badge>
                </TableCell>
                <TableCell>
                  <Button
                    variant="outline"
                    size="icon"
                    :title="t('companyPortal.proposals.index.detail')"
                    @click="router.push({ name: 'company.proposals.detail', params: { id: row.id } })"
                  >
                    <Eye class="w-4 h-4 text-slate-600" />
                  </Button>
                </TableCell>
              </TableRow>
            </template>
            <TableEmpty v-else-if="!isLoading" />
          </TableBody>
        </Table>
      </div>

      <TablePagination
        :page-index="pageIndex"
        :page-count="data?.data?.meta?.last_page || 1"
        :total-data="data?.data?.meta?.total"
        :per-page="perPage"
        :is-loading="isLoading"
        :can-previous-page="pageIndex > 1"
        :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
        @update:page-index="handlePageChange"
        @update:per-page="handlePerPageChange"
      />
    </div>
  </div>
</template>
