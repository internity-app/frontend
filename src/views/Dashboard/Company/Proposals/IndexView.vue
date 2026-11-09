<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCompanyProposalsQuery } from '@/hooks/Company/Proposals/proposal.queries';
import { PROPOSAL_STATUS_OPTIONS, PROPOSAL_STATUS_VARIANTS } from '@/types/School/PlacementProposals/placementProposal';
import { FileText, Eye } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import type { ProposalStatus, ProposalStudent } from '@/types/School/PlacementProposals/placementProposal';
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

const columns = computed<ColumnDef<CompanyProposal>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyPortal.proposals.columns.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'proposal',
    header: t('companyPortal.proposals.columns.proposal'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.proposal_number || t('companyPortal.proposals.noNumber')),
      h('span', { class: 'text-xs text-slate-500' }, formatDate(row.original.sent_to_company_at ?? row.original.created_at)),
    ]),
  },
  {
    id: 'school',
    header: t('companyPortal.proposals.columns.school'),
    cell: ({ row }) => h('span', { class: 'text-sm font-semibold text-navy-internity' }, row.original.school?.name || '-'),
  },
  {
    id: 'period',
    header: t('companyPortal.proposals.columns.period'),
    cell: ({ row }) => h('span', { class: 'text-xs text-slate-600' }, row.original.internship_period?.name || '-'),
  },
  {
    id: 'students',
    header: t('companyPortal.proposals.columns.students'),
    cell: ({ row }) => {
      const list = row.original.application_students;
      const unanswered = list.filter((s) => !isAnswered(s)).length;
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'text-sm text-slate-700' }, t('companyPortal.proposals.studentsTotal', { count: list.length })),
        h('span', { class: 'text-xs text-slate-500' }, t('companyPortal.proposals.studentsUnanswered', { count: unanswered })),
      ]);
    },
  },
  {
    accessorKey: 'status',
    header: t('companyPortal.proposals.columns.status'),
    cell: ({ row }) => h(Badge, { variant: PROPOSAL_STATUS_VARIANTS[row.original.status] }, () => statusLabel(row.original.status)),
  },
  {
    id: 'actions',
    header: t('companyPortal.proposals.columns.actions'),
    cell: ({ row }) => h(Button, {
      variant: 'outline',
      size: 'icon',
      title: t('companyPortal.proposals.index.detail'),
      onClick: () => router.push({ name: 'company.proposals.detail', params: { id: row.original.id } }),
    }, () => h(Eye, { class: 'w-4 h-4 text-slate-600' })),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyPortal.proposals.index.title')"
      :subtitle="t('companyPortal.proposals.index.subtitle')"
      :icon="FileText"
    />

    <BaseTable
      :columns="columns"
      :data="data?.data?.data || []"
      :is-loading="isLoading"
      :page-index="pageIndex"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="perPage"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    >
      <template #toolbar>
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
              <SelectItem v-for="option in PROPOSAL_STATUS_OPTIONS" :key="option" :value="option">{{ statusLabel(option) }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </template>
    </BaseTable>
  </div>
</template>
